import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, desc, sql, count } from "drizzle-orm";
import { calculateArenaWarriorPoints, calculateSoloPoints } from "@/utils/points";
import { UserService } from "./user.service";
import { NotificationRepo } from "@/repositories/notification.repo";

export const BattleService = {
  /**
   * Record a Solo Battle attempt, update category progress, grant points
   */
  async recordSoloAttempt(userId, { levelId, score, maxScore, timeSpentSeconds, outcome }) {
    if (!userId || !levelId) throw new Error("User ID and Level ID are required");

    // Fetch Level to identify the category
    const level = await db.query.levels.findFirst({
      where: eq(schema.levels.id, levelId),
    });
    if (!level) throw new Error("Level not found");

    // Start database transaction
    return await db.transaction(async (tx) => {
      // 1. Insert battle attempt
      const [attempt] = await tx.insert(schema.battleAttempts).values({
        userId,
        pointsGained: score,
        wpsGained: 0, // no warrior points for solo battles
        outcome,
      }).returning();

      // 2. Insert into PointsHistory
      if (score > 0) {
        await tx.insert(schema.pointsHistory).values({
          userId,
          amount: score,
          source: "solo_battle",
          referenceId: attempt.id,
        });
      }

      // 3. Upsert user progress (total cumulative points)
      const existingProgress = await tx.query.userProgress.findFirst({
        where: eq(schema.userProgress.userId, userId),
      });

      if (existingProgress) {
        await tx.update(schema.userProgress)
          .set({
            totalPoints: existingProgress.totalPoints + score,
            updatedAt: new Date(),
          })
          .where(eq(schema.userProgress.userId, userId));
      } else {
        await tx.insert(schema.userProgress).values({
          userId,
          totalPoints: score,
          totalWarriorPoints: 0,
        });
      }

      // 4. Update category-specific progress
      const existsCategoryProg = await tx.query.categoryProgress.findFirst({
        where: and(
          eq(schema.categoryProgress.userId, userId),
          eq(schema.categoryProgress.categoryId, level.categoryId)
        ),
      });

      const isCompleted = outcome === "win";
      const completionIncrement = isCompleted ? 1 : 0;

      if (existsCategoryProg) {
        const nextCompleted = Math.min(
          existsCategoryProg.totalLevels,
          existsCategoryProg.completedLevels + (isCompleted && existsCategoryProg.completedLevels < level.levelNumber ? 1 : 0)
        );

        await tx.update(schema.categoryProgress)
          .set({
            completedLevels: nextCompleted,
            bestScore: Math.max(existsCategoryProg.bestScore, score),
            totalTimeSpent: existsCategoryProg.totalTimeSpent + timeSpentSeconds,
            lastPlayedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(schema.categoryProgress.id, existsCategoryProg.id));
      } else {
        // Count total levels in category
        const levelsCount = await tx.select({ count: count() })
          .from(schema.levels)
          .where(eq(schema.levels.categoryId, level.categoryId));
        
        await tx.insert(schema.categoryProgress).values({
          userId,
          categoryId: level.categoryId,
          totalLevels: Number(levelsCount[0]?.count || 100),
          completedLevels: isCompleted ? 1 : 0,
          bestScore: score,
          totalTimeSpent: timeSpentSeconds,
          lastPlayedAt: new Date(),
        });
      }

      // 5. Update user daily streak (outside txn handles its own errors silently/gracefully)
      try {
        await UserService.updateDailyStreak(userId);
      } catch (err) {
        console.error("Failed to update streak:", err);
      }

      // 6. Archive to general battle history
      await tx.insert(schema.battleHistory).values({
        userId,
        battleType: "solo",
        battleId: attempt.id,
        score,
        maxScore,
        outcome,
        timeSpentSeconds,
      });

      return attempt;
    });
  },

  /**
   * Record Arena PVP Attempt, grant Warrior Points (WP) based on placement
   */
  async recordArenaAttempt(userId, { arenaBattleId, placement, totalPlayers, score, maxScore, timeSpentSeconds, outcome }) {
    if (!userId || !arenaBattleId) throw new Error("User ID and Arena Battle ID are required");

    const wps = calculateArenaWarriorPoints(placement, totalPlayers);

    return await db.transaction(async (tx) => {
      // 1. Insert attempt
      const [attempt] = await tx.insert(schema.battleAttempts).values({
        userId,
        arenaBattleId,
        pointsGained: score,
        wpsGained: wps,
        outcome,
      }).returning();

      // 2. Insert into points history
      if (score > 0) {
        await tx.insert(schema.pointsHistory).values({
          userId,
          amount: score,
          source: "arena_battle",
          referenceId: attempt.id,
        });
      }

      // 3. Insert into warrior points history
      if (wps !== 0) {
        await tx.insert(schema.warriorPointsHistory).values({
          userId,
          amount: wps,
          source: outcome === "win" ? "arena_win" : "arena_participation",
          referenceId: attempt.id,
        });
      }

      // 4. Update user progress (XP and Warrior Points totals)
      const progress = await tx.query.userProgress.findFirst({
        where: eq(schema.userProgress.userId, userId),
      });

      if (progress) {
        await tx.update(schema.userProgress)
          .set({
            totalPoints: progress.totalPoints + score,
            totalWarriorPoints: progress.totalWarriorPoints + wps,
            updatedAt: new Date(),
          })
          .where(eq(schema.userProgress.userId, userId));
      } else {
        await tx.insert(schema.userProgress).values({
          userId,
          totalPoints: score,
          totalWarriorPoints: wps,
        });
      }

      // 5. Update Leaderboard entry
      const leaderboardVal = await tx.query.leaderboard.findFirst({
        where: eq(schema.leaderboard.userId, userId),
      });

      const playedInc = 1;
      const wonInc = outcome === "win" ? 1 : 0;

      if (leaderboardVal) {
        await tx.update(schema.leaderboard)
          .set({
            totalPoints: leaderboardVal.totalPoints + score,
            warriorPoints: leaderboardVal.warriorPoints + wps,
            gamesPlayed: leaderboardVal.gamesPlayed + playedInc,
            gamesWon: leaderboardVal.gamesWon + wonInc,
            updatedAt: new Date(),
          })
          .where(eq(schema.leaderboard.userId, userId));
      } else {
        await tx.insert(schema.leaderboard).values({
          userId,
          totalPoints: score,
          warriorPoints: wps,
          gamesPlayed: playedInc,
          gamesWon: wonInc,
          rank: 0, // dynamic rank is computed query-time
        });
      }

      // 6. Archive to general battle history
      await tx.insert(schema.battleHistory).values({
        userId,
        battleType: "arena",
        battleId: arenaBattleId,
        score,
        maxScore,
        outcome,
        timeSpentSeconds,
        wpEarned: wps,
      });

      return attempt;
    });
  },

  /**
   * Recalculate and update rank positions on the leaderboard
   */
  async updateLeaderboardRanks() {
    // Standard SQL window function for rank calculations
    await db.execute(sql`
      WITH Ranked AS (
        SELECT id, ROW_NUMBER() OVER (ORDER BY warrior_points DESC, total_points DESC) as calculated_rank
        FROM leaderboard
      )
      UPDATE leaderboard l
      SET rank = r.calculated_rank, updated_at = NOW()
      FROM Ranked r
      WHERE l.id = r.id;
    `);
  }
};
