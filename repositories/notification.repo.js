import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, desc, count } from "drizzle-orm";
import { NOTIFICATION_TYPES } from "@/constants";

export const NotificationRepo = {
  /**
   * Create a notification for a user
   */
  async create({ userId, type, title, message, referenceId = null }) {
    const [notif] = await db.insert(schema.notifications)
      .values({ userId, type, title, message, referenceId, isRead: false })
      .returning();
    return notif;
  },

  /**
   * Get unread notifications for a user (most recent first)
   */
  async findUnread(userId) {
    return db.select().from(schema.notifications)
      .where(and(eq(schema.notifications.userId, userId), eq(schema.notifications.isRead, false)))
      .orderBy(desc(schema.notifications.createdAt))
      .limit(20);
  },

  /**
   * Get all notifications for a user (paginated)
   */
  async findAll(userId, { page = 1, pageSize = 10 } = {}) {
    const offset = (page - 1) * pageSize;
    const [rows, totalRes] = await Promise.all([
      db.select().from(schema.notifications)
        .where(eq(schema.notifications.userId, userId))
        .orderBy(desc(schema.notifications.createdAt))
        .limit(pageSize).offset(offset),
      db.select({ count: count() }).from(schema.notifications).where(eq(schema.notifications.userId, userId)),
    ]);
    return { rows, total: Number(totalRes[0]?.count || 0) };
  },

  /**
   * Mark all notifications as read for a user
   */
  async markAllRead(userId) {
    await db.update(schema.notifications)
      .set({ isRead: true })
      .where(eq(schema.notifications.userId, userId));
  },

  /**
   * Mark a single notification as read
   */
  async markRead(notificationId) {
    await db.update(schema.notifications)
      .set({ isRead: true })
      .where(eq(schema.notifications.id, notificationId));
  },

  /**
   * Count unread notifications
   */
  async countUnread(userId) {
    const res = await db.select({ count: count() })
      .from(schema.notifications)
      .where(and(eq(schema.notifications.userId, userId), eq(schema.notifications.isRead, false)));
    return Number(res[0]?.count || 0);
  },
};
