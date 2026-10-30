import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { sendEmail } from "@/lib/mailer";


export async function POST(request) {
  try {
    const { userId: clerkId } = await auth();
    const body = await request.json();
    const { name, email, subject, message } = body;

    if (!name || !email || !message) {
      return NextResponse.json({ error: "Name, email, and message are required." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Invalid email address." }, { status: 400 });
    }
    if (message.length < 10) {
      return NextResponse.json({ error: "Message too short." }, { status: 400 });
    }

    let dbUserId = null;
    if (clerkId) {
      const user = await db.query.users.findFirst({ where: eq(schema.users.clerkId, clerkId) });
      dbUserId = user?.id || null;
    }

    await db.insert(schema.contactMessages).values({
      userId: dbUserId,
      name,
      email,
      subject: subject || "Contact Form Submission",
      message,
      status: "pending",
    });

    try {
      await sendEmail({
        to: email,
        subject: "We received your message! ⚔️",
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #0c1220; color: #fff; padding: 20px; border-radius: 10px;">
            <h2 style="color: #a855f7;">Message Received</h2>
            <p>Hi ${name},</p>
            <p>Thank you for reaching out to BattleByte. We have received your inquiry regarding <strong>"${subject || "No Subject"}"</strong>.</p>
            <p>Our support team will review it and get back to you shortly.</p>
            <div style="background: rgba(255,255,255,0.05); padding: 15px; border-radius: 8px; margin: 20px 0;">
              <strong>Your message:</strong>
              <p style="white-space: pre-wrap;">${message}</p>
            </div>
            <a href="https://battlebyte.vercel.app/dashboard" style="display:inline-block; padding: 12px 24px; background: #9333ea; color: #fff; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 10px;">Go to Dashboard</a>
          </div>
        `
      });
    } catch (mailErr) {
      console.error("[EMAIL] Contact confirmation failed:", mailErr.message);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[CONTACT API ERROR]", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
