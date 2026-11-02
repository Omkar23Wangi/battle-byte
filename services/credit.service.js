import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, lt } from "drizzle-orm";
import { CREDIT_COSTS } from "@/constants";

/**
 * Returns a "YYYY-MM-DD" string for a date in the given timezone (default Asia/Kolkata).
 */
export function getMidnightDate(date = new Date(), timeZone = "Asia/Kolkata") {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch (_) {
    return date.toISOString().split("T")[0];
  }
}

/**
 * Checks whether 12:00 AM midnight has arrived since `lastDate`.
 * If lastDate is missing, returns true.
 * Compares in Asia/Kolkata (IST) and fallback UTC.
 */
export function hasMidnightPassed(lastDate, now = new Date()) {
  if (!lastDate) return true;
  const dLast = new Date(lastDate);
  if (isNaN(dLast.getTime())) return true;

  // 1. Compare calendar days in IST (Asia/Kolkata)
  const lastIST = getMidnightDate(dLast, "Asia/Kolkata");
  const nowIST = getMidnightDate(now, "Asia/Kolkata");
  if (nowIST > lastIST) return true;

  // 2. Also check calendar days in UTC
  const lastUTC = dLast.toISOString().split("T")[0];
  const nowUTC = now.toISOString().split("T")[0];
  if (nowUTC > lastUTC) return true;

  return false;
}

/**
 * Refills daily 50 credit quota for a user if midnight has passed.
 * - If user has 0, 20, 45, etc., it refills back to 50.
 * - If user already has 50 (or more), it stays as is (50).
 * - Updates lastCreditRefillAt so it only refills once per calendar day.
 */
export async function checkAndRefillDailyCredits(user) {
  if (!user || !user.id) return user;

  const now = new Date();
  const needsRefill = hasMidnightPassed(user.lastCreditRefillAt, now);

  if (needsRefill) {
    const currentCredits = user.creditPoints ?? CREDIT_COSTS.DEFAULT_USER_CREDITS;
    // If user has less than default 50 points (e.g. 0, 20, 45), refill back to 50
    // If user already had 50 points, it stays as is (50)
    const newCredits = Math.max(currentCredits, CREDIT_COSTS.DEFAULT_USER_CREDITS);

    try {
      await db
        .update(schema.users)
        .set({
          creditPoints: newCredits,
          lastCreditRefillAt: now,
          updatedAt: now,
        })
        .where(eq(schema.users.id, user.id));

      user.creditPoints = newCredits;
      user.lastCreditRefillAt = now;
    } catch (err) {
      console.error("Failed to refill daily credits for user:", user.id, err);
    }
  }

  return user;
}

/**
 * Checks if a user has an active subscription.
 * Handles automatic plan expiration if the planExpiryDate has passed.
 */
export async function isSubscriptionActive(user) {
  if (!user) return false;
  if (user.role === "admin") return true;

  const plan = (user.currentPlan || "free").toLowerCase();
  if (plan === "free") return false;

  if (!user.planExpiryDate) {
    return false;
  }

  const expiry = new Date(user.planExpiryDate);
  const now = new Date();

  if (expiry > now) {
    return true;
  }

  // Plan has expired: reset plan to "free" in database
  try {
    await db
      .update(schema.users)
      .set({
        currentPlan: "free",
        updatedAt: new Date(),
      })
      .where(eq(schema.users.id, user.id));
    user.currentPlan = "free";
  } catch (err) {
    console.error("Failed to reset expired plan:", err);
  }

  return false;
}

/**
 * Deducts credit points for a battle if the user does not have an active subscription.
 * Automatically checks and refills credits if midnight has passed.
 * If user has active subscription, access is unlimited and 0 credits are deducted.
 *
 * @param {string} userId
 * @param {number} cost - Number of credit points required
 * @param {string} battleType - E.g. "Solo Battle" or "Live Arena"
 * @returns {Promise<{ success: boolean, unlimited: boolean, remainingCredits: number, deducted: number, redirectToPayment?: boolean, message?: string }>}
 */
export async function deductBattleCredits(userId, cost, battleType = "battle") {
  if (!userId) {
    throw new Error("User ID is required to deduct battle credits");
  }

  let user = await db.query.users.findFirst({
    where: eq(schema.users.id, userId),
  });

  if (!user) {
    throw new Error("User not found");
  }

  // Refill daily quota if midnight has passed
  user = await checkAndRefillDailyCredits(user);

  const active = await isSubscriptionActive(user);
  if (active) {
    return {
      success: true,
      unlimited: true,
      deducted: 0,
      remainingCredits: user.creditPoints ?? CREDIT_COSTS.DEFAULT_USER_CREDITS,
    };
  }

  const currentCredits = user.creditPoints ?? CREDIT_COSTS.DEFAULT_USER_CREDITS;

  if (currentCredits < cost) {
    return {
      success: false,
      redirectToPayment: true,
      currentCredits,
      cost,
      message: `Insufficient credit points! You need ${cost} credit points to start a ${battleType}. You currently have ${currentCredits} credit points. Free users receive 50 credit points daily quota refilling every midnight.`,
    };
  }

  const newCredits = currentCredits - cost;

  await db
    .update(schema.users)
    .set({
      creditPoints: newCredits,
      updatedAt: new Date(),
    })
    .where(eq(schema.users.id, user.id));

  return {
    success: true,
    unlimited: false,
    deducted: cost,
    remainingCredits: newCredits,
  };
}

/**
 * Refunds credit points if a match/room was cancelled before starting.
 * Subscribed users have unlimited credits, so no refund action needed for them.
 */
export async function refundBattleCredits(userId, cost) {
  if (!userId || !cost) return;
  try {
    const user = await db.query.users.findFirst({
      where: eq(schema.users.id, userId),
    });
    if (!user) return;

    const active = await isSubscriptionActive(user);
    if (active) return;

    const newCredits = (user.creditPoints ?? CREDIT_COSTS.DEFAULT_USER_CREDITS) + cost;
    await db
      .update(schema.users)
      .set({
        creditPoints: newCredits,
        updatedAt: new Date(),
      })
      .where(eq(schema.users.id, userId));
  } catch (err) {
    console.error("Error refunding battle credits:", err);
  }
}

/**
 * Batch refills all users who currently have less than 50 credits back to 50.
 * Can be called by midnight cron API or background task.
 */
export async function refillAllUsersDailyCredits() {
  const now = new Date();
  try {
    await db
      .update(schema.users)
      .set({
        creditPoints: CREDIT_COSTS.DEFAULT_USER_CREDITS,
        lastCreditRefillAt: now,
        updatedAt: now,
      })
      .where(lt(schema.users.creditPoints, CREDIT_COSTS.DEFAULT_USER_CREDITS));
    return { success: true, timestamp: now };
  } catch (err) {
    console.error("Failed bulk refill:", err);
    throw err;
  }
}
