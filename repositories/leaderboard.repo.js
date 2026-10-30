import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, desc, asc } from "drizzle-orm";

export const LeaderboardRepo = {
  /**
   * Get global leaderboard ordered by warrior points
   */
  async getGlobal({ limit = 50, sortBy = "warriorPoints" } = {}) {
    const orderCol = sortBy === "points" ? schema.leaderboard.totalPoints : schema.leaderboard.warriorPoints;
    return db.select({
      id: schema.leaderboard.id,
      userId: schema.leaderboard.userId,
      rank: schema.leaderboard.rank,
      totalPoints: schema.leaderboard.totalPoints,
      warriorPoints: schema.leaderboard.warriorPoints,
      gamesWon: schema.leaderboard.gamesWon,
      gamesPlayed: schema.leaderboard.gamesPlayed,
      username: schema.profiles.username,
      displayName: schema.profiles.displayName,
      avatarUrl: schema.profiles.avatarUrl,
    })
    .from(schema.leaderboard)
    .leftJoin(schema.profiles, eq(schema.leaderboard.userId, schema.profiles.userId))
    .orderBy(desc(orderCol))
    .limit(limit);
  },

  /**
   * Get rank of a specific user
   */
  async getUserRank(userId) {
    return db.query.leaderboard.findFirst({ where: eq(schema.leaderboard.userId, userId) });
  },

  /**
   * Update a user's leaderboard stats
   */
  async upsertStats(userId, { totalPoints, warriorPoints, gamesWon, gamesPlayed }) {
    const existing = await db.query.leaderboard.findFirst({ where: eq(schema.leaderboard.userId, userId) });
    if (existing) {
      await db.update(schema.leaderboard)
        .set({ totalPoints, warriorPoints, gamesWon, gamesPlayed, updatedAt: new Date() })
        .where(eq(schema.leaderboard.userId, userId));
    } else {
      await db.insert(schema.leaderboard)
        .values({ userId, totalPoints, warriorPoints, gamesWon, gamesPlayed });
    }
  },
};
