import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, desc, asc, ilike, count, sql } from "drizzle-orm";

export const UserRepo = {
  async findByClerkId(clerkId) {
    return db.query.users.findFirst({ where: eq(schema.users.clerkId, clerkId) });
  },

  async findById(id) {
    return db.query.users.findFirst({ where: eq(schema.users.id, id) });
  },

  async findWithProfile(userId) {
    const user = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
    const profile = await db.query.profiles.findFirst({ where: eq(schema.profiles.userId, userId) });
    return { user, profile };
  },

  async create({ clerkId, email, role = "user", creditPoints = 50 }) {
    const [user] = await db.insert(schema.users).values({ clerkId, email, role, creditPoints }).returning();
    return user;
  },

  async update(userId, fields) {
    const [updated] = await db.update(schema.users)
      .set({ ...fields, updatedAt: new Date() })
      .where(eq(schema.users.id, userId))
      .returning();
    return updated;
  },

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

  async findByEmail(email) {
    return db.query.users.findFirst({ where: eq(schema.users.email, email) });
  },
};
