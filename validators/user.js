import { z } from "zod";

export const updateProfileSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be under 30 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores")
    .optional(),
  displayName: z.string().min(1, "Display name required").max(60, "Display name too long").optional(),
  bio: z.string().max(300, "Bio must be under 300 characters").optional(),
  avatarUrl: z.string().url("Invalid avatar URL").optional().or(z.literal("")),
});

export const updateNotificationsSchema = z.object({
  emailNotifications: z.boolean(),
  battleNotifications: z.boolean(),
  friendNotifications: z.boolean(),
  paymentNotifications: z.boolean(),
  marketingEmails: z.boolean(),
});

export const updateSettingsSchema = z.object({
  theme: z.enum(["dark", "light", "system"]).optional(),
  language: z.string().max(10).optional(),
  timezone: z.string().max(100).optional(),
  soundEnabled: z.boolean().optional(),
  animationsEnabled: z.boolean().optional(),
  compactMode: z.boolean().optional(),
});

export const reportUserSchema = z.object({
  reportedUserId: z.string().uuid("Invalid user ID"),
  reason: z.string().min(10, "Reason must be at least 10 characters").max(500, "Reason too long"),
  itemType: z.enum(["friend", "battle", "chat", "bug"]).optional().default("friend"),
});
