import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and } from "drizzle-orm";
import { NotificationRepo } from "@/repositories/notification.repo";
import { sendEmail } from "@/lib/mailer";
import { NOTIFICATION_TYPES } from "@/constants";

export const NotificationService = {
  /**
   * Send notification to a user, with optional email fallback
   */
  async notify(userId, { type, title, message, referenceId = null }) {
    if (!userId || !type || !title || !message) throw new Error("Incomplete notification payload");

    // 1. Write notification record to database
    const notification = await NotificationRepo.create({
      userId,
      type,
      title,
      message,
      referenceId,
    });

    // 2. Fetch user preferences to check if email fallback is desired
    const user = await db.query.users.findFirst({
      where: eq(schema.users.id, userId),
    });

    if (user && user.emailNotifications) {
      // Determine preference category checks
      let hasNotificationToggled = true;
      if (type === NOTIFICATION_TYPES.FRIEND_REQUEST && !user.friendNotifications) {
        hasNotificationToggled = false;
      }
      if (type === NOTIFICATION_TYPES.BATTLE_RESULT && !user.battleNotifications) {
        hasNotificationToggled = false;
      }
      if (type === NOTIFICATION_TYPES.PAYMENT && !user.paymentNotifications) {
        hasNotificationToggled = false;
      }

      if (hasNotificationToggled) {
        sendEmail({
          to: user.email,
          subject: `BattleByte: ${title}`,
          html: `
            <h3>${title}</h3>
            <p>${message}</p>
            <hr />
            <small>You are receiving this because your email notifications are enabled. Adjust these settings anytime in your profile dashboard.</small>
          `,
        }).catch(err => console.error("Email notification dispatch failed:", err));
      }
    }

    return notification;
  },

  /**
   * Send a friend invite notification
   */
  async notifyFriendRequest(userId, senderName, senderId) {
    return this.notify(userId, {
      type: NOTIFICATION_TYPES.FRIEND_REQUEST || "friend_request",
      title: "New Friend Request",
      message: `${senderName} wants to connect with you.`,
      referenceId: senderId,
    });
  },

  /**
   * Send pvp arena battle result
   */
  async notifyBattleResult(userId, opponentName, placement, pointsGained) {
    const isWinner = placement === 1;
    const title = isWinner ? "Victory in the Arena!" : "Battle Completed";
    const message = isWinner
      ? `You placed 1st against ${opponentName} and earned ${pointsGained} Warrior Points!`
      : `You placed ${placement} against ${opponentName} (Points: +${pointsGained}). Keep practicing!`;

    return this.notify(userId, {
      type: NOTIFICATION_TYPES.BATTLE_RESULT || "battle_result",
      title,
      message,
    });
  }
};
