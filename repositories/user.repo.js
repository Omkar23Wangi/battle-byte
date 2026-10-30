import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, desc, asc, ilike, count, sql } from "drizzle-orm";

export const UserRepo = {
  /**
   * Find a user by their Clerk ID
   */
  async findByClerkId(clerkId) {
    return db.query.users.findFirst({ where: eq(schema.users.clerkId, clerkId) });
  },

  /**
   * Find a user by internal UUID
   */
  async findById(id) {
    return db.query.users.findFirst({ where: eq(schema.users.id, id) });
  },

  /**
   * Get user with their profile joined
   */
  async findWithProfile(userId) {
    const user = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
    const profile = await db.query.profiles.findFirst({ where: eq(schema.profiles.userId, userId) });
    return { user, profile };
  },

  /**
   * Create a new user record
   */
  async create({ clerkId, email, role = "user" }) {
    const [user] = await db.insert(schema.users).values({ clerkId, email, role }).returning();
    return user;
  },

  /**
   * Update user fields
   */
  async update(userId, fields) {
    const [updated] = await db.update(schema.users)
      .set({ ...fields, updatedAt: new Date() })
      .where(eq(schema.users.id, userId))
      .returning();
    return updated;
  },

  /**
   * Paginate all users (admin)
   */
  async paginate({ page = 1, pageSize = 10, query = "", role }) {
    const offset = (page - 1) * pageSize;
    let whereClause = query ? ilike(schema.users.email, "%" + query + "%") : undefined;
    if (role && whereClause) {
      whereClause = and(whereClause, eq(schema.users.role, role));
    } else if (role) {
      whereClause = eq(schema.users.role, role);
    }

    const [rows, totalRes] = await Promise.all([
      db.select().from(schema.users)
        .where(whereClause)
        .orderBy(desc(schema.users.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ count: count() }).from(schema.users).where(whereClause),
    ]);

    return { rows, total: Number(totalRes[0]?.count || 0) };
  },

  /**
   * Find user by email
   */
  async findByEmail(email) {
    return db.query.users.findFirst({ where: eq(schema.users.email, email) });
  },
};
