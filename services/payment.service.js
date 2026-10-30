import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, desc } from "drizzle-orm";
import { razorpay } from "@/lib/razorpay";
import { PaymentRepo } from "@/repositories/payment.repo";
import { PLAN_QUOTAS } from "@/constants";
import { generateInvoicePDFContent } from "@/utils/response"; // or create simple inline html/invoice data 
import { sendEmail } from "@/lib/mailer";

export const PaymentService = {
  /**
   * Create Razorpay Order and insert pending payment reference
   */
  async createRazorpayOrder(userId, { planId, amount }) {
    if (!userId || !planId || !amount) throw new Error("Missing billing details");

    // Standard Razorpay options
    const options = {
      amount, // amount in the smallest currency unit (paise)
      currency: "INR",
      receipt: `receipt_plan_${planId}_${Date.now().toString().slice(-6)}`,
    };

    const order = await razorpay.orders.create(options);

    // Save pending transaction reference 
    await PaymentRepo.createPending({
      userId,
      orderId: order.id,
      amount,
      planId,
    });

    return {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    };
  },

  /**
   * Validate Payment Signature, upgrade plan, allocate quota, and issue invoice
   */
  async verifyAndGrantPremium(userId, { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId }) {
    const crypto = await import("crypto");
    const generated_signature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (generated_signature !== razorpay_signature) {
      throw new Error("Invalid Razorpay payment signature verification failed");
    }

    const quotaAmount = PLAN_QUOTAS[planId] || 0;
    const purchaseDate = new Date();
    const expiryDate = new Date();
    expiryDate.setMonth(expiryDate.getMonth() + 1); // 30-day plan interval

    const invoiceNumber = `INV-${Date.now().toString().slice(-8).toUpperCase()}`;

    // Perform transaction to ensure atomic DB updates
    return await db.transaction(async (tx) => {
      // 1. Double check payment matching orderId
      const pendingPayment = await tx.query.payments.findFirst({
        where: eq(schema.payments.orderId, razorpay_order_id),
      });
      if (!pendingPayment) throw new Error("Payment transaction check failed: orderId not logged");

      // 2. Update user's premium plan, expiry date and quota allocation
      const user = await tx.query.users.findFirst({
        where: eq(schema.users.id, userId),
      });
      if (!user) throw new Error("User associated with transaction not found");

      const newQuota = user.battleQuota + quotaAmount;

      await tx.update(schema.users)
        .set({
          currentPlan: planId,
          battleQuota: newQuota,
          planExpiryDate: expiryDate,
          purchaseDate: purchaseDate,
          updatedAt: new Date(),
        })
        .where(eq(schema.users.id, userId));

      // 3. Mark payment record successful
      const successfulPayment = await tx.update(schema.payments)
        .set({
          paymentId: razorpay_payment_id,
          signature: razorpay_signature,
          status: "success",
          invoiceNumber,
          purchaseDate,
          expiryDate,
          updatedAt: new Date(),
        })
        .where(eq(schema.payments.orderId, razorpay_order_id))
        .returning();

      // 4. Generate Invoice record
      const subtotal = pendingPayment.amount; // total includes taxes in this simplification
      const gstAmount = Math.floor(subtotal * 0.18); // 18% GST calculation
      const totalAmount = subtotal;

      const [invoice] = await tx.insert(schema.invoices).values({
        userId,
        paymentId: pendingPayment.id,
        invoiceNumber,
        planName: planId.toUpperCase(),
        subtotal: subtotal - gstAmount,
        gstAmount,
        totalAmount,
        currency: "INR",
        issuedAt: purchaseDate,
        paidAt: purchaseDate,
        status: "paid",
      }).returning();

      // 5. Build/Send payment receipt notification in background
      try {
        await tx.insert(schema.notifications).values({
          userId,
          type: "payment",
          title: "Payment Successful",
          message: `Your premium billing plan ${planId.toUpperCase()} is active! Quota added: ${quotaAmount} battles.`,
        });

        // Trigger welcome premium email receipt asynchronously
        if (user.emailNotifications && user.paymentNotifications) {
          sendEmail({
            to: user.email,
            subject: `BattleByte Billing Invoice: ${invoiceNumber}`,
            html: `
              <h2>Payment Received!</h2>
              <p>Thanks for upgrading to ${planId.toUpperCase()} plan.</p>
              <p><strong>Invoice Details:</strong></p>
              <ul>
                <li>Invoice Reference: ${invoiceNumber}</li>
                <li>Total Amount: INR ${(totalAmount / 100).toFixed(2)} (including GST)</li>
                <li>Plan Expiry: ${expiryDate.toLocaleDateString()}</li>
              </ul>
              <p>Your custom AI generators are unlocked!</p>
            `,
          }).catch(err => console.error("Billing receipt email trigger failed:", err));
        }
      } catch (err) {
        console.error("Billing messaging triggers failed:", err);
      }

      return { payment: successfulPayment[0], invoice };
    });
  }
};
