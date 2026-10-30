import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, desc, count } from "drizzle-orm";

export const PaymentRepo = {
  /**
   * Create a new pending payment record
   */
  async createPending({ userId, orderId, amount, currency = "INR", planId }) {
    const [payment] = await db.insert(schema.payments)
      .values({ userId, orderId, amount, currency, status: "pending", planId })
      .returning();
    return payment;
  },

  /**
   * Find payment by Razorpay order ID
   */
  async findByOrderId(orderId) {
    return db.query.payments.findFirst({ where: eq(schema.payments.orderId, orderId) });
  },

  /**
   * Mark a payment as successful and add invoice details
   */
  async markSuccess(orderId, { paymentId, signature, invoiceNumber, purchaseDate, expiryDate }) {
    const [updated] = await db.update(schema.payments)
      .set({ paymentId, signature, status: "success", invoiceNumber, purchaseDate, expiryDate })
      .where(eq(schema.payments.orderId, orderId))
      .returning();
    return updated;
  },

  /**
   * Get all payments for a user
   */
  async findByUser(userId) {
    return db.select().from(schema.payments)
      .where(eq(schema.payments.userId, userId))
      .orderBy(desc(schema.payments.createdAt));
  },

  /**
   * Get paginated payments (admin view with email join)
   */
  async paginate({ page = 1, pageSize = 10, status }) {
    const offset = (page - 1) * pageSize;
    const whereClause = status ? eq(schema.payments.status, status) : undefined;

    const [rows, totalRes] = await Promise.all([
      db.select({
        id: schema.payments.id,
        orderId: schema.payments.orderId,
        invoiceNumber: schema.payments.invoiceNumber,
        amount: schema.payments.amount,
        currency: schema.payments.currency,
        status: schema.payments.status,
        planId: schema.payments.planId,
        createdAt: schema.payments.createdAt,
        purchaseDate: schema.payments.purchaseDate,
        userEmail: schema.users.email,
      })
      .from(schema.payments)
      .leftJoin(schema.users, eq(schema.payments.userId, schema.users.id))
      .where(whereClause)
      .orderBy(desc(schema.payments.createdAt))
      .limit(pageSize).offset(offset),
      db.select({ count: count() }).from(schema.payments).where(whereClause),
    ]);

    return { rows, total: Number(totalRes[0]?.count || 0) };
  },

  /**
   * Mark a payment as refunded
   */
  async markRefunded(paymentId) {
    const [updated] = await db.update(schema.payments)
      .set({ status: "refunded" })
      .where(eq(schema.payments.id, paymentId))
      .returning();
    return updated;
  },
};
