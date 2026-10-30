import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, gt } from "drizzle-orm";
import { RATE_LIMITS } from "@/constants";

export const RateLimitService = {
  async checkRateLimit(userId, action) {
    if (!userId || !action) return;

    const limitConfig = RATE_LIMITS[action.toUpperCase()];
    if (!limitConfig) return; 

    const { max, windowHours } = limitConfig;
    const now = new Date();
    const windowStart = new Date(now.getTime() - windowHours * 60 * 60 * 1000);

    let limitRecord = await db.query.rateLimits.findFirst({
      where: and(
        eq(schema.rateLimits.userId, userId),
        eq(schema.rateLimits.action, action)
      ),
    });

    if (!limitRecord) {
      await db.insert(schema.rateLimits).values({
        userId,
        action,
        count: 1,
        windowStart: now,
      });
      return;
    }

    const firstRequestTime = new Date(limitRecord.windowStart);
    if (firstRequestTime < windowStart) {
      await db.update(schema.rateLimits)
        .set({
          count: 1,
          windowStart: now,
          updatedAt: now,
        })
        .where(eq(schema.rateLimits.id, limitRecord.id));
      return;
    }

    if (limitRecord.count >= max) {
      throw new Error(`Rate limit exceeded for activity: ${action}. Limit: ${max} requests per ${windowHours} hours.`);
    }

    // Increment existing counter
    await db.update(schema.rateLimits)
      .set({
        count: limitRecord.count + 1,
        updatedAt: now,
      })
      .where(eq(schema.rateLimits.id, limitRecord.id));
  }
};
