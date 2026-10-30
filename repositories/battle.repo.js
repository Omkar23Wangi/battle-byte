import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, desc, count, ilike, or } from "drizzle-orm";

export const BattleRepo = {
  /**
   * Find an arena battle by ID
   */
  async findById(id) {
    return db.query.arenaBattles.findFirst({ where: eq(schema.arenaBattles.id, id) });
  },

  /**
   * Get paginated arena battles with optional filters
   */
  async paginate({ page = 1, pageSize = 10, status, categoryName, difficulty, query }) {
    const offset = (page - 1) * pageSize;
    const conditions = [];
    if (status) conditions.push(eq(schema.arenaBattles.status, status));
    if (categoryName) conditions.push(eq(schema.arenaBattles.categoryName, categoryName));
    if (difficulty) conditions.push(eq(schema.arenaBattles.difficulty, difficulty));
    if (query) conditions.push(ilike(schema.arenaBattles.title, "%" + query + "%"));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totalRes] = await Promise.all([
      db.select().from(schema.arenaBattles)
        .where(whereClause)
        .orderBy(desc(schema.arenaBattles.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ count: count() }).from(schema.arenaBattles).where(whereClause),
    ]);

    return { rows, total: Number(totalRes[0]?.count || 0) };
  },

  /**
   * Create a new arena battle
   */
  async create(values) {
    const [battle] = await db.insert(schema.arenaBattles).values(values).returning();
    return battle;
  },

  /**
   * Update an arena battle
   */
  async update(id, fields) {
    const [updated] = await db.update(schema.arenaBattles)
      .set({ ...fields, updatedAt: new Date() })
      .where(eq(schema.arenaBattles.id, id))
      .returning();
    return updated;
  },

  /**
   * Get user battle history
   */
  async getUserHistory(userId, { page = 1, pageSize = 10 } = {}) {
    const offset = (page - 1) * pageSize;
    const [rows, totalRes] = await Promise.all([
      db.select().from(schema.battleHistory)
        .where(eq(schema.battleHistory.userId, userId))
        .orderBy(desc(schema.battleHistory.archivedAt))
        .limit(pageSize).offset(offset),
      db.select({ count: count() }).from(schema.battleHistory).where(eq(schema.battleHistory.userId, userId)),
    ]);
    return { rows, total: Number(totalRes[0]?.count || 0) };
  },
};
