import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { sendEmail, MailTemplates } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.query.users.findFirst({ where: eq(schema.users.clerkId, clerkId) });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId } = await req.json();

    const secret = process.env.RAZORPAY_KEY_SECRET;
    const generated = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (generated !== razorpay_signature) {
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
    }

    // Determine plan settings based on planId
    let additions = 0;
    let planName = "Basic Plan";
    let durationDays = 15;

    const p = (planId || "").toLowerCase();
    if (p.includes("advanced") || p.includes("premium") || p.includes("299") || p.includes("6")) {
      additions = 6;
      planName = "Premium Plan";
      durationDays = 60; // 2 months unlimited
    } else if (p.includes("pro") || p.includes("199") || p.includes("4")) {
      additions = 4;
      planName = "Pro Plan";
      durationDays = 30; // 1 month unlimited
    } else {
      additions = 2; // Basic
      planName = "Basic Plan";
      durationDays = 15; // 15 days unlimited
    }

    const nextQuota = user.battleQuota + additions;
    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}-${user.id.slice(0, 4).toUpperCase()}`;
    const now = new Date();
    const durationMs = durationDays * 24 * 60 * 60 * 1000;
    const baseTime = (user.planExpiryDate && new Date(user.planExpiryDate) > now)
      ? new Date(user.planExpiryDate).getTime()
      : now.getTime();
    const expiry = new Date(baseTime + durationMs);

    // Update payment record to success
    await db.update(schema.payments).set({
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
      status: "success",
      invoiceNumber: invoiceNumber,
      purchaseDate: now,
      expiryDate: expiry
    }).where(eq(schema.payments.orderId, razorpay_order_id));

    // Update users table
    await db.update(schema.users).set({
      currentPlan: planName,
      battleQuota: nextQuota,
      purchaseDate: now,
      planExpiryDate: expiry,
      updatedAt: now,
    }).where(eq(schema.users.id, user.id));

    // Get payment amount for email
    const paymentRec = await db.query.payments.findFirst({
       where: eq(schema.payments.orderId, razorpay_order_id)
    });

    // Send Mail if enabled
    if (user.paymentNotifications) {
      const template = MailTemplates.paymentSuccess({
        invoiceNumber,
        planName,
        amount: paymentRec?.amount || 0,
        battlesAdded: additions
      });
      await sendEmail({ to: user.email, ...template });
    }

    return NextResponse.json({ success: true, newQuota: nextQuota });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Verification failed" }, { status: 500 });
  }
}
