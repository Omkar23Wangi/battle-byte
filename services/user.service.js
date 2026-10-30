import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, desc, sql, count } from "drizzle-orm";
import { UserRepo } from "@/repositories/user.repo";
import { NOTIFICATION_TYPES } from "@/constants";
import { currentUser } from "@clerk/nextjs/server";

export const UserService = {
  /**
   * Ensures a user and their profile exist in the system (Clerk synchronization)
   */
  async ensureUserExists(clerkId, email) {
    if (!clerkId) throw new Error("Clerk ID is required");

    // Get user from Clerk
    const clerkUser = await currentUser();
    if (!clerkUser) throw new Error("User not found in Clerk");

    const primaryEmail = clerkUser.emailAddresses.find(e => e.id === clerkUser.primaryEmailAddressId)?.emailAddress || email;
    const displayName = clerkUser.fullName || clerkUser.firstName || `Warrior #${clerkId.slice(-4)}`;
    const avatarUrl = clerkUser.profileImageUrl || "";
    const username = clerkUser.username || `warrior_${clerkId.slice(-6)}`;

    let user = await UserRepo.findByClerkId(clerkId);
    if (!user) {
      user = await UserRepo.create({
        clerkId,
        email: primaryEmail,
        role: "user",
      });
    } else if (user.email !== primaryEmail) {
      user = await UserRepo.update(user.id, { email: primaryEmail });
    }

    // Ensure Profile exists for user
    let profile = await db.query.profiles.findFirst({
      where: eq(schema.profiles.userId, user.id),
    });
    if (!profile) {
      await db.insert(schema.profiles).values({
        userId: user.id,
        username,
        displayName,
        avatarUrl,
      });
    } else {
      // Update profile if fields are not set yet
      const updateData = {};
      if (!profile.displayName) updateData.displayName = displayName;
      if (!profile.username) updateData.username = username;
      if (!profile.avatarUrl) updateData.avatarUrl = avatarUrl;
      if (Object.keys(updateData).length > 0) {
        await db.update(schema.profiles).set({
          ...updateData,
          updatedAt: new Date(),
        }).where(eq(schema.profiles.userId, user.id));
      }
    }

    // Ensure Settings exist for user
    let settings = await db.query.userSettings.findFirst({
      where: eq(schema.userSettings.userId, user.id),
    });
    if (!settings) {
      await db.insert(schema.userSettings).values({
        userId: user.id,
        theme: "dark",
        soundEnabled: true,
        animationsEnabled: true,
      });
    }

    return user;
  },

  /**
   * Update profile fields (with validation done in target controllers)
   */
  async processProfileUpdate(userId, profileData) {
    const { username, displayName, bio, avatarUrl } = profileData;
    
    // Check username uniqueness if changing
    if (username) {
      const existing = await db.query.profiles.findFirst({
        where: eq(schema.profiles.username, username),
      });
      if (existing && existing.userId !== userId) {
        throw new Error("Username is already taken");
      }
    }

    const updateFields = {};
    if (username !== undefined) updateFields.username = username;
    if (displayName !== undefined) updateFields.displayName = displayName;
    if (bio !== undefined) updateFields.bio = bio;
    if (avatarUrl !== undefined) updateFields.avatarUrl = avatarUrl;

    await db.update(schema.profiles)
      .set({ ...updateFields, updatedAt: new Date() })
      .where(eq(schema.profiles.userId, userId));

    return this.getUserDashboard(userId);
  },

  /**
   * Update settings fields
   */
  async processSettingsUpdate(userId, settingsData) {
    const existing = await db.query.userSettings.findFirst({
      where: eq(schema.userSettings.userId, userId),
    });

    if (existing) {
      await db.update(schema.userSettings)
        .set({ ...settingsData, updatedAt: new Date() })
        .where(eq(schema.userSettings.userId, userId));
    } else {
      await db.insert(schema.userSettings).values({
        userId,
        ...settingsData,
      });
    }
    
    return db.query.userSettings.findFirst({
      where: eq(schema.userSettings.userId, userId),
    });
  },

  /**
   * Get main user dashboard status (points, notifications settings, streaks, achievements)
   */
  async getUserDashboard(userId) {
    const user = await UserRepo.findById(userId);
    if (!user) throw new Error("User not found");

    const profile = await db.query.profiles.findFirst({
      where: eq(schema.profiles.userId, userId),
    });

    const settings = await db.query.userSettings.findFirst({
      where: eq(schema.userSettings.userId, userId),
    }) || { theme: "dark", soundEnabled: true, animationsEnabled: true };

    const streak = await db.query.dailyStreaks.findFirst({
      where: eq(schema.dailyStreaks.userId, userId),
    }) || { currentStreak: 0, maxStreak: 0 };

    // Aggregate XP and WP from userProgress
    const progress = await db.select({
      points: sql`SUM(${schema.userProgress.totalPoints})`,
      wps: sql`SUM(${schema.userProgress.totalWarriorPoints})`
    }).from(schema.userProgress).where(eq(schema.userProgress.userId, userId));

    const pointsVal = Number(progress[0]?.points || 0);
    const wpsVal = Number(progress[0]?.wps || 0);

    // Count achievements unlocked
    const achs = await db.select({ count: count() })
      .from(schema.userAchievements)
      .where(eq(schema.userAchievements.userId, userId));

    return {
      userId: user.id,
      clerkId: user.clerkId,
      email: user.email,
      role: user.role,
      currentPlan: user.currentPlan,
      battleQuota: user.battleQuota,
      planExpiryDate: user.planExpiryDate,
      emailNotifications: user.emailNotifications,
      battleNotifications: user.battleNotifications,
      friendNotifications: user.friendNotifications,
      paymentNotifications: user.paymentNotifications,
      marketingEmails: user.marketingEmails,
      username: profile?.username || "warrior",
      displayName: profile?.displayName || "Warrior",
      avatarUrl: profile?.avatarUrl || "",
      bio: profile?.bio || "",
      dailyStreak: streak.currentStreak,
      maxStreak: streak.maxStreak,
      points: pointsVal,
      warriorPoints: wpsVal,
      unlockedAchievements: achs[0]?.count || 0,
      settings,
    };
  },

  /**
   * Automatically progress daily streaks upon new active participation
   */
  async updateDailyStreak(userId) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingStreak = await db.query.dailyStreaks.findFirst({
      where: eq(schema.dailyStreaks.userId, userId),
    });

    if (!existingStreak) {
      await db.insert(schema.dailyStreaks).values({
        userId,
        currentStreak: 1,
        maxStreak: 1,
        lastActiveDate: today,
      });
      return;
    }

    const lastActive = new Date(existingStreak.lastActiveDate);
    lastActive.setHours(0,0,0,0);

    const diffDays = Math.floor((today.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      const nextStreak = existingStreak.currentStreak + 1;
      const nextMax = Math.max(nextStreak, existingStreak.maxStreak);
      await db.update(schema.dailyStreaks)
        .set({
          currentStreak: nextStreak,
          maxStreak: nextMax,
          lastActiveDate: today,
          updatedAt: new Date(),
        })
        .where(eq(schema.dailyStreaks.userId, userId));
      
      // Award points for streak
      await this.checkAndAwardStreakAchievements(userId, nextStreak);
    } else if (diffDays > 1) {
      await db.update(schema.dailyStreaks)
        .set({
          currentStreak: 1,
          lastActiveDate: today,
          updatedAt: new Date(),
        })
        .where(eq(schema.dailyStreaks.userId, userId));
    }
  },

  /**
   * Lock/Unlock and notify achievements
   */
  async checkAndAwardStreakAchievements(userId, currentStreak) {
    const achievementsList = await db.query.achievements.findMany({
      where: eq(schema.achievements.category, "streak"),
    });

    for (const ach of achievementsList) {
      if (currentStreak >= ach.threshold) {
        // Unlock achievement
        const unlocked = await db.query.userAchievements.findFirst({
          where: and(
            eq(schema.userAchievements.userId, userId),
            eq(schema.userAchievements.achievementId, ach.id)
          ),
        });

        if (!unlocked) {
          await db.insert(schema.userAchievements).values({
            userId,
            achievementId: ach.id,
            progress: ach.threshold,
          });

          // Create notification
          await db.insert(schema.notifications).values({
            userId,
            type: NOTIFICATION_TYPES.ACHIEVEMENT || "achievement",
            title: `Achievement Unlocked: ${ach.title}`,
            message: ach.description,
          });
        }
      }
    }
  }
};
