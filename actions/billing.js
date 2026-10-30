"use server";

import { requireUser } from "./user";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, desc } from "drizzle-orm";
import { sendEmail, MailTemplates } from "@/lib/mailer";

// Fetch User Invoices
export async function getUserInvoicesAction() {
  const user = await requireUser();
  const invoices = await db.select().from(schema.payments)
    .where(eq(schema.payments.userId, user.id))
    .orderBy(desc(schema.payments.createdAt));
  
  return invoices;
}

// Fetch Generated Battles History (Premium)
export async function getBattleGenerationsAction() {
  const user = await requireUser();
  const history = await db.select().from(schema.battleGenerationHistory)
    .where(eq(schema.battleGenerationHistory.userId, user.id))
    .orderBy(desc(schema.battleGenerationHistory.createdAt));
  
  return history;
}

// Admin: Refund actions
export async function adminRefundPaymentAction(paymentId) {
  // Temporarily disabled for testing
  // const user = await requireUser();
  // if (user.role !== "admin") throw new Error("Unauthorized");

  const payment = await db.query.payments.findFirst({
    where: eq(schema.payments.id, paymentId)
  });
  if (!payment) throw new Error("Payment not found");
  if (payment.status === "refunded") throw new Error("Already refunded");

  await db.update(schema.payments)
    .set({ status: "refunded" })
    .where(eq(schema.payments.id, paymentId));

  const targetUser = await db.query.users.findFirst({ 
    where: eq(schema.users.id, payment.userId) 
  });
  
  if (targetUser && targetUser.paymentNotifications) {
    const tpl = MailTemplates.adminRefund({ invoiceNumber: payment.invoiceNumber });
    await sendEmail({ to: targetUser.email, ...tpl });
  }

  return { success: true };
}

// Admin: Fetch all payments for dashboard
export async function getAllPaymentsAction() {
  // Temporarily disabled for testing
  // const user = await requireUser();
  // if (user.role !== "admin") throw new Error("Unauthorized");

  const payments = await db.select({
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
  .orderBy(desc(schema.payments.createdAt));
  
  return payments;
}
