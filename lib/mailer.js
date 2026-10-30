import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.NODEMAILER_HOST || "smtp.gmail.com",
  port: parseInt(process.env.NODEMAILER_PORT || "587", 10),
  secure: process.env.NODEMAILER_SECURE === "true", // true for 465, false for other ports
  auth: {
    user: process.env.NODEMAILER_EMAIL, 
    pass: process.env.NODEMAILER_PASSWORD, 
  },
});

const DEFAULT_SENDER = `"BattleByte" <${process.env.NODEMAILER_EMAIL}>`;

export async function sendEmail({ to, subject, html }) {
  try {
    const info = await transporter.sendMail({
      from: DEFAULT_SENDER,
      to,
      subject,
      html,
    });
    console.log("Message sent: %s", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Error sending email:", error);
    return { success: false, error: error.message };
  }
}

// Example Templates
export const MailTemplates = {
  welcome: (username) => ({
    subject: "Welcome to BattleByte! ⚔️",
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #0c1220; color: #fff; padding: 20px; border-radius: 10px;">
        <h1 style="color: #a855f7;">Welcome to BattleByte!</h1>
        <p>Hello ${username},</p>
        <p>We are thrilled to have you join our arena. You can now compete in real-time battles, climb the leaderboards, and enhance your skills.</p>
        <a href="https://battlebyte.vercel.app/dashboard" style="display:inline-block; padding: 12px 24px; background: #9333ea; color: #fff; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 10px;">Go to Dashboard</a>
      </div>
    `
  }),
  paymentSuccess: (params) => ({
    subject: `Your BattleByte Receipt - ${params.invoiceNumber}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #0c1220; color: #fff; padding: 20px; border-radius: 10px;">
        <h1 style="color: #10b981;">Payment Successful ✅</h1>
        <p>Hi there,</p>
        <p>Thank you for buying the <strong>${params.planName}</strong> plan.</p>
        <div style="background: rgba(255,255,255,0.05); padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Invoice Number:</strong> ${params.invoiceNumber}</p>
          <p><strong>Amount Paid:</strong> ₹${(params.amount / 100).toFixed(2)}</p>
          <p><strong>AI Battle Quota:</strong> +${params.battlesAdded} Battles</p>
        </div>
        <a href="https://battlebyte.vercel.app/dashboard/payments" style="color: #a855f7;">View Invoices</a>
      </div>
    `
  }),
  adminRefund: (params) => ({
    subject: `BattleByte Refund Processed`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #0c1220; color: #fff; padding: 20px; border-radius: 10px;">
        <h1 style="color: #ef4444;">Payment Refunded</h1>
        <p>Your payment for invoice <strong>${params.invoiceNumber}</strong> has been refunded by administration.</p>
        <p>If you have any questions, please contact our support team.</p>
      </div>
    `
  }),
};
