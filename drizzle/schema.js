import { pgTable, uuid, varchar, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// 1. Users
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  clerkId: varchar("clerk_id", { length: 255 }).unique().notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  role: varchar("role", { length: 50 }).default("user").notNull(), // admin or user
  currentPlan: varchar("current_plan", { length: 50 }).default("free").notNull(),
  battleQuota: integer("battle_quota").default(0).notNull(),
  planExpiryDate: timestamp("plan_expiry_date"),
  purchaseDate: timestamp("purchase_date"),
  emailNotifications: boolean("email_notifications").default(true).notNull(),
  battleNotifications: boolean("battle_notifications").default(true).notNull(),
  friendNotifications: boolean("friend_notifications").default(true).notNull(),
  paymentNotifications: boolean("payment_notifications").default(true).notNull(),
  marketingEmails: boolean("marketing_emails").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 2. Profiles
export const profiles = pgTable("profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).unique().notNull(),
  username: varchar("username", { length: 255 }).unique(),
  displayName: varchar("display_name", { length: 255 }),
  avatarUrl: text("avatar_url"),
  bio: text("bio"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 3. Categories
export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).unique().notNull(),
  slug: varchar("slug", { length: 255 }).unique().notNull(),
  description: text("description"),
  icon: varchar("icon", { length: 100 }), // Lucide icon identifier
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 4. Levels
export const levels = pgTable("levels", {
  id: uuid("id").defaultRandom().primaryKey(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "cascade" }).notNull(),
  levelNumber: integer("level_number").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  xpReward: integer("xp_reward").default(5).notNull(),
  unlockedByDefault: boolean("unlocked_by_default").default(false).notNull(),
  isPublished: boolean("is_published").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 5. Solo Battles
export const soloBattles = pgTable("solo_battles", {
  id: uuid("id").defaultRandom().primaryKey(),
  levelId: uuid("level_id").references(() => levels.id, { onDelete: "cascade" }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  timeLimitSeconds: integer("time_limit_seconds").default(300).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 6. Arena Battles
export const arenaBattles = pgTable("arena_battles", {
  id: uuid("id").defaultRandom().primaryKey(),
  // Player-vs-player fields (nullable for admin-published arenas)
  challengerId: uuid("challenger_id").references(() => users.id, { onDelete: "cascade" }),
  opponentId: uuid("opponent_id").references(() => users.id, { onDelete: "cascade" }),
  winnerId: uuid("winner_id").references(() => users.id),
  // Admin-managed public battle fields
  title: varchar("title", { length: 255 }),
  description: text("description"),
  categoryName: varchar("category_name", { length: 100 }),
  difficulty: varchar("difficulty", { length: 50 }).default("medium"),
  type: varchar("type", { length: 50 }).default("public"), // public, private, friendly
  members: integer("members").default(2),
  duration: integer("duration").default(120), // seconds
  questionCount: integer("question_count").default(5),
  visibility: varchar("visibility", { length: 50 }).default("public"),
  questions: text("questions"), // JSON stringified
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  status: varchar("status", { length: 50 }).default("active").notNull(), // pending, active, completed, cancelled
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 7. Battle Questions
export const battleQuestions = pgTable("battle_questions", {
  id: uuid("id").defaultRandom().primaryKey(),
  soloBattleId: uuid("solo_battle_id").references(() => soloBattles.id, { onDelete: "set null" }),
  arenaBattleId: uuid("arena_battle_id").references(() => arenaBattles.id, { onDelete: "set null" }),
  questionType: varchar("question_type", { length: 100 }).notNull(), // MCQ, typing, arrange, match, code, puzzle, etc.
  questionData: jsonb("question_data").notNull(), // JSON structure with parameters
  points: integer("points").default(5).notNull(),
  difficulty: varchar("difficulty", { length: 50 }).default("medium").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 8. Battle Answers
export const battleAnswers = pgTable("battle_answers", {
  id: uuid("id").defaultRandom().primaryKey(),
  questionId: uuid("question_id").references(() => battleQuestions.id, { onDelete: "cascade" }).notNull(),
  isCorrect: boolean("is_correct").default(false).notNull(),
  answerText: text("answer_text").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 9. Battle Attempts
export const battleAttempts = pgTable("battle_attempts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  battleId: uuid("battle_id").notNull(), // References solo_battles.id or arena_battles.id depending on attemptType
  attemptType: varchar("attempt_type", { length: 50 }).notNull(), // solo, arena
  status: varchar("status", { length: 50 }).default("started").notNull(), // started, completed
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

// 10. Battle Results
export const battleResults = pgTable("battle_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  attemptId: uuid("attempt_id").references(() => battleAttempts.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  score: integer("score").default(0).notNull(),
  timeSpentSeconds: integer("time_spent_seconds"),
  xpGained: integer("xp_gained").default(0).notNull(),
  wpsGained: integer("wps_gained").default(0).notNull(), // Warrior Points
  outcome: varchar("outcome", { length: 50 }), // win, loss, draw
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 11. Arena Requests
export const arenaRequests = pgTable("arena_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  roomId: uuid("room_id").references(() => multiplayerRooms.id, { onDelete: "cascade" }),
  senderId: uuid("sender_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  receiverId: uuid("receiver_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, accepted, declined
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 12. Friends
export const friends = pgTable("friends", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  friendId: uuid("friend_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  status: varchar("status", { length: 50 }).default("active").notNull(), // active, blocked
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 13. Friend Requests
export const friendRequests = pgTable("friend_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  senderId: uuid("sender_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  receiverId: uuid("receiver_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, accepted, declined
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 14. Payments
export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  orderId: varchar("order_id", { length: 255 }).notNull(),
  paymentId: varchar("payment_id", { length: 255 }),
  signature: varchar("signature", { length: 255 }),
  amount: integer("amount").notNull(),
  gst: integer("gst").default(0).notNull(),
  currency: varchar("currency", { length: 10 }).default("INR").notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, success, failed
  planId: varchar("plan_id", { length: 100 }).notNull(),
  invoiceNumber: varchar("invoice_number", { length: 100 }),
  purchaseDate: timestamp("purchase_date"),
  expiryDate: timestamp("expiry_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 15. Leaderboard
export const leaderboard = pgTable("leaderboard", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  rank: integer("rank"),
  points: integer("points").default(0).notNull(),
  warriorPoints: integer("warrior_points").default(0).notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "cascade" }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 16. Feedback
export const feedback = pgTable("feedback", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  message: text("message").notNull(),
  rating: integer("rating"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 17. Reports
export const reports = pgTable("reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  reportedUserId: uuid("reported_user_id").references(() => users.id, { onDelete: "set null" }),
  itemType: varchar("item_type", { length: 100 }), // battle, chat, bug
  itemId: uuid("item_id"),
  reason: text("reason").notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, resolved
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 18. User Progress
export const userProgress = pgTable("user_progress", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "cascade" }).notNull(),
  currentLevelNumber: integer("current_level_number").default(1).notNull(),
  totalPoints: integer("total_points").default(0).notNull(),
  totalWarriorPoints: integer("total_warrior_points").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 19. Daily Streak
export const dailyStreak = pgTable("daily_streak", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).unique().notNull(),
  currentStreak: integer("current_streak").default(0).notNull(),
  maxStreak: integer("max_streak").default(0).notNull(),
  lastCompletedAt: timestamp("last_completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 20. Points History
export const pointsHistory = pgTable("points_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  amount: integer("amount").notNull(),
  source: varchar("source", { length: 50 }).notNull(), // solo_battle, achievement, streak_bonus
  referenceId: uuid("reference_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 21. Warrior Points History
export const warriorPointsHistory = pgTable("warrior_points_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  amount: integer("amount").notNull(),
  source: varchar("source", { length: 50 }).notNull(), // arena_win, arena_tie
  referenceId: uuid("reference_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 22. Battle Generation History
export const battleGenerationHistory = pgTable("battle_generation_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  prompt: text("prompt").notNull(),
  responseData: jsonb("response_data"),
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, success, failed
  battleId: uuid("battle_id").references(() => arenaBattles.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 23. Generated Battles
export const generatedBattles = pgTable("generated_battles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "cascade" }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  content: jsonb("content").notNull(),
  levelNumber: integer("level_number"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 24. Notifications
export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  type: varchar("type", { length: 50 }).notNull(), // friend_req, arena_req, sys, achievement
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  referenceId: uuid("reference_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 25. Admin Logs
export const adminLogs = pgTable("admin_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  adminId: uuid("admin_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  action: varchar("action", { length: 255 }).notNull(),
  targetTable: varchar("target_table", { length: 100 }),
  targetId: uuid("target_id"),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 26. Multiplayer Rooms
export const multiplayerRooms = pgTable("multiplayer_rooms", {
  id: uuid("id").defaultRandom().primaryKey(),
  battleId: uuid("battle_id").references(() => arenaBattles.id, { onDelete: "cascade" }),
  categoryName: varchar("category_name", { length: 100 }).notNull(),
  difficulty: varchar("difficulty", { length: 50 }).default("medium").notNull(),
  status: varchar("status", { length: 50 }).default("waiting").notNull(), // waiting, countdown, live, completed, cancelled
  currQuestionIndex: integer("curr_question_index").default(-1).notNull(),
  timerStartedAt: timestamp("timer_started_at"),
  membersLimit: integer("members_limit").default(2).notNull(),
  durationLimit: integer("duration_limit").default(120).notNull(), // seconds
  questionCount: integer("question_count").default(5).notNull(),
  isFriendly: boolean("is_friendly").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 27. Multiplayer Players
export const multiplayerPlayers = pgTable("multiplayer_players", {
  id: uuid("id").defaultRandom().primaryKey(),
  roomId: uuid("room_id").references(() => multiplayerRooms.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  username: varchar("username", { length: 255 }).notNull(),
  avatarUrl: text("avatar_url"),
  status: varchar("status", { length: 50 }).default("joining").notNull(),
  score: integer("score").default(0).notNull(),
  answers: jsonb("answers").default([]).notNull(),
  currQuestionIndex: integer("curr_question_index").default(0).notNull(),
  lastActive: timestamp("last_active").defaultNow().notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

// 28. Achievements
export const achievements = pgTable("achievements", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 100 }).unique().notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  icon: varchar("icon", { length: 100 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(), // battle, streak, social, premium
  threshold: integer("threshold").default(1).notNull(), // how many actions needed
  xpReward: integer("xp_reward").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 29. User Achievements
export const userAchievements = pgTable("user_achievements", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  achievementId: uuid("achievement_id").references(() => achievements.id, { onDelete: "cascade" }).notNull(),
  unlockedAt: timestamp("unlocked_at").defaultNow().notNull(),
  progress: integer("progress").default(0).notNull(), // current progress toward threshold
});

// 30. User Settings
export const userSettings = pgTable("user_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).unique().notNull(),
  theme: varchar("theme", { length: 50 }).default("dark").notNull(),
  language: varchar("language", { length: 10 }).default("en").notNull(),
  timezone: varchar("timezone", { length: 100 }).default("Asia/Kolkata").notNull(),
  soundEnabled: boolean("sound_enabled").default(true).notNull(),
  animationsEnabled: boolean("animations_enabled").default(true).notNull(),
  compactMode: boolean("compact_mode").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 31. Contact Messages
export const contactMessages = pgTable("contact_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  subject: varchar("subject", { length: 500 }),
  message: text("message").notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, read, replied
  ipAddress: varchar("ip_address", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 32. AI Requests
export const aiRequests = pgTable("ai_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  model: varchar("model", { length: 100 }).notNull(),
  prompt: text("prompt").notNull(),
  tokensUsed: integer("tokens_used"),
  latencyMs: integer("latency_ms"),
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, success, failed
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 33. AI Responses
export const aiResponses = pgTable("ai_responses", {
  id: uuid("id").defaultRandom().primaryKey(),
  requestId: uuid("request_id").references(() => aiRequests.id, { onDelete: "cascade" }).notNull(),
  responseData: jsonb("response_data"),
  rawText: text("raw_text"),
  parsedSuccessfully: boolean("parsed_successfully").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 34. Invoices
export const invoices = pgTable("invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  paymentId: uuid("payment_id").references(() => payments.id, { onDelete: "cascade" }),
  invoiceNumber: varchar("invoice_number", { length: 100 }).unique().notNull(),
  planName: varchar("plan_name", { length: 100 }).notNull(),
  subtotal: integer("subtotal").notNull(), // in paise
  gstAmount: integer("gst_amount").default(0).notNull(),
  totalAmount: integer("total_amount").notNull(),
  currency: varchar("currency", { length: 10 }).default("INR").notNull(),
  issuedAt: timestamp("issued_at").defaultNow().notNull(),
  dueAt: timestamp("due_at"),
  paidAt: timestamp("paid_at"),
  status: varchar("status", { length: 50 }).default("paid").notNull(), // paid, refunded, cancelled
});

// 35. Rate Limits
export const rateLimits = pgTable("rate_limits", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  action: varchar("action", { length: 100 }).notNull(), // ai_generate, friend_request, battle_request, contact
  count: integer("count").default(0).notNull(),
  windowStart: timestamp("window_start").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 36. Error Logs
export const errorLogs = pgTable("error_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  errorType: varchar("error_type", { length: 100 }).notNull(), // api, db, payment, ai, email
  message: text("message").notNull(),
  stack: text("stack"),
  route: varchar("route", { length: 500 }),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 37. Category Progress
export const categoryProgress = pgTable("category_progress", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "cascade" }).notNull(),
  totalLevels: integer("total_levels").default(0).notNull(),
  completedLevels: integer("completed_levels").default(0).notNull(),
  bestScore: integer("best_score").default(0).notNull(),
  totalTimeSpent: integer("total_time_spent").default(0).notNull(), // in seconds
  lastPlayedAt: timestamp("last_played_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 38. Battle History
export const battleHistory = pgTable("battle_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  battleType: varchar("battle_type", { length: 50 }).notNull(), // solo, arena, multiplayer
  battleId: uuid("battle_id").notNull(),
  categoryName: varchar("category_name", { length: 100 }),
  difficulty: varchar("difficulty", { length: 50 }),
  score: integer("score").default(0).notNull(),
  maxScore: integer("max_score").default(0).notNull(),
  outcome: varchar("outcome", { length: 50 }), // win, loss, draw, incomplete
  timeSpentSeconds: integer("time_spent_seconds"),
  questionsTotal: integer("questions_total"),
  questionsCorrect: integer("questions_correct"),
  xpEarned: integer("xp_earned").default(0).notNull(),
  wpEarned: integer("wp_earned").default(0).notNull(),
  archivedAt: timestamp("archived_at").defaultNow().notNull(),
});// =============================================
// RELATIONS (defined after all tables to avoid circular refs)
// =============================================

export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(profiles, { fields: [users.id], references: [profiles.userId] }),
  settings: one(userSettings, { fields: [users.id], references: [userSettings.userId] }),
  payments: many(payments),
  notifications: many(notifications),
  aiRequests: many(aiRequests),
  userAchievements: many(userAchievements),
  battleAttempts: many(battleAttempts),
  contactMessages: many(contactMessages),
  categoryProgress: many(categoryProgress),
  errorLogs: many(errorLogs),
  battleHistory: many(battleHistory),
  invoices: many(invoices),
}));

export const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(users, { fields: [profiles.userId], references: [users.id] }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  levels: many(levels),
  categoryProgress: many(categoryProgress),
}));

export const levelsRelations = relations(levels, ({ one, many }) => ({
  category: one(categories, { fields: [levels.categoryId], references: [categories.id] }),
  soloBattles: many(soloBattles),
}));

export const soloBattlesRelations = relations(soloBattles, ({ one, many }) => ({
  level: one(levels, { fields: [soloBattles.levelId], references: [levels.id] }),
  questions: many(battleQuestions),
}));

export const arenaBattlesRelations = relations(arenaBattles, ({ one, many }) => ({
  challenger: one(users, { fields: [arenaBattles.challengerId], references: [users.id], relationName: "challenger" }),
  opponent: one(users, { fields: [arenaBattles.opponentId], references: [users.id], relationName: "opponent" }),
  winner: one(users, { fields: [arenaBattles.winnerId], references: [users.id], relationName: "winner" }),
  createdBy: one(users, { fields: [arenaBattles.createdById], references: [users.id], relationName: "createdBy" }),
  questions: many(battleQuestions),
  attempts: many(battleAttempts),
}));

export const battleQuestionsRelations = relations(battleQuestions, ({ one, many }) => ({
  soloBattle: one(soloBattles, { fields: [battleQuestions.soloBattleId], references: [soloBattles.id] }),
  arenaBattle: one(arenaBattles, { fields: [battleQuestions.arenaBattleId], references: [arenaBattles.id] }),
  answers: many(battleAnswers),
}));

export const battleAnswersRelations = relations(battleAnswers, ({ one }) => ({
  question: one(battleQuestions, { fields: [battleAnswers.questionId], references: [battleQuestions.id] }),
}));

export const battleAttemptsRelations = relations(battleAttempts, ({ one }) => ({
  user: one(users, { fields: [battleAttempts.userId], references: [users.id] }),
  arenaBattle: one(arenaBattles, { fields: [battleAttempts.battleId], references: [arenaBattles.id] }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  user: one(users, { fields: [payments.userId], references: [users.id] }),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  user: one(users, { fields: [invoices.userId], references: [users.id] }),
  payment: one(payments, { fields: [invoices.paymentId], references: [payments.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));

export const achievementsRelations = relations(achievements, ({ many }) => ({
  userAchievements: many(userAchievements),
}));

export const userAchievementsRelations = relations(userAchievements, ({ one }) => ({
  user: one(users, { fields: [userAchievements.userId], references: [users.id] }),
  achievement: one(achievements, { fields: [userAchievements.achievementId], references: [achievements.id] }),
}));

export const userSettingsRelations = relations(userSettings, ({ one }) => ({
  user: one(users, { fields: [userSettings.userId], references: [users.id] }),
}));

export const contactMessagesRelations = relations(contactMessages, ({ one }) => ({
  user: one(users, { fields: [contactMessages.userId], references: [users.id] }),
}));

export const aiRequestsRelations = relations(aiRequests, ({ one, many }) => ({
  user: one(users, { fields: [aiRequests.userId], references: [users.id] }),
  responses: many(aiResponses),
}));

export const aiResponsesRelations = relations(aiResponses, ({ one }) => ({
  request: one(aiRequests, { fields: [aiResponses.requestId], references: [aiRequests.id] }),
}));

export const rateLimitsRelations = relations(rateLimits, ({ one }) => ({
  user: one(users, { fields: [rateLimits.userId], references: [users.id] }),
}));

export const errorLogsRelations = relations(errorLogs, ({ one }) => ({
  user: one(users, { fields: [errorLogs.userId], references: [users.id] }),
}));

export const categoryProgressRelations = relations(categoryProgress, ({ one }) => ({
  user: one(users, { fields: [categoryProgress.userId], references: [users.id] }),
  category: one(categories, { fields: [categoryProgress.categoryId], references: [categories.id] }),
}));

export const battleHistoryRelations = relations(battleHistory, ({ one }) => ({
  user: one(users, { fields: [battleHistory.userId], references: [users.id] }),
}));
