import { pgTable, uuid, varchar, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  clerkId: varchar("clerk_id", { length: 255 }).unique().notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  role: varchar("role", { length: 50 }).default("user").notNull(), 
  currentPlan: varchar("current_plan", { length: 50 }).default("free").notNull(),
  battleQuota: integer("battle_quota").default(0).notNull(),
  creditPoints: integer("credit_points").default(50).notNull(),
  lastCreditRefillAt: timestamp("last_credit_refill_at").defaultNow(),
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

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).unique().notNull(),
  slug: varchar("slug", { length: 255 }).unique().notNull(),
  description: text("description"),
  icon: varchar("icon", { length: 100 }), 
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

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

export const soloBattles = pgTable("solo_battles", {
  id: uuid("id").defaultRandom().primaryKey(),
  levelId: uuid("level_id").references(() => levels.id, { onDelete: "cascade" }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  timeLimitSeconds: integer("time_limit_seconds").default(300).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const arenaBattles = pgTable("arena_battles", {
  id: uuid("id").defaultRandom().primaryKey(),
  challengerId: uuid("challenger_id").references(() => users.id, { onDelete: "cascade" }),
  opponentId: uuid("opponent_id").references(() => users.id, { onDelete: "cascade" }),
  winnerId: uuid("winner_id").references(() => users.id),
  title: varchar("title", { length: 255 }),
  description: text("description"),
  categoryName: varchar("category_name", { length: 100 }),
  difficulty: varchar("difficulty", { length: 50 }).default("medium"),
  type: varchar("type", { length: 50 }).default("public"), 
  members: integer("members").default(2),
  duration: integer("duration").default(120), 
  questionCount: integer("question_count").default(5),
  visibility: varchar("visibility", { length: 50 }).default("public"),
  questions: text("questions"), 
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  status: varchar("status", { length: 50 }).default("active").notNull(), 
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const battleQuestions = pgTable("battle_questions", {
  id: uuid("id").defaultRandom().primaryKey(),
  soloBattleId: uuid("solo_battle_id").references(() => soloBattles.id, { onDelete: "set null" }),
  arenaBattleId: uuid("arena_battle_id").references(() => arenaBattles.id, { onDelete: "set null" }),
  questionType: varchar("question_type", { length: 100 }).notNull(), 
  questionData: jsonb("question_data").notNull(), 
  points: integer("points").default(5).notNull(),
  difficulty: varchar("difficulty", { length: 50 }).default("medium").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const battleAnswers = pgTable("battle_answers", {
  id: uuid("id").defaultRandom().primaryKey(),
  questionId: uuid("question_id").references(() => battleQuestions.id, { onDelete: "cascade" }).notNull(),
  isCorrect: boolean("is_correct").default(false).notNull(),
  answerText: text("answer_text").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const battleAttempts = pgTable("battle_attempts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  battleId: uuid("battle_id").notNull(), 
  attemptType: varchar("attempt_type", { length: 50 }).notNull(), 
  status: varchar("status", { length: 50 }).default("started").notNull(), 
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export const battleResults = pgTable("battle_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  attemptId: uuid("attempt_id").references(() => battleAttempts.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  score: integer("score").default(0).notNull(),
  timeSpentSeconds: integer("time_spent_seconds"),
  xpGained: integer("xp_gained").default(0).notNull(),
  wpsGained: integer("wps_gained").default(0).notNull(), 
  outcome: varchar("outcome", { length: 50 }), 
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const arenaRequests = pgTable("arena_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  roomId: uuid("room_id").references(() => multiplayerRooms.id, { onDelete: "cascade" }),
  senderId: uuid("sender_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  receiverId: uuid("receiver_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), 
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const friends = pgTable("friends", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  friendId: uuid("friend_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  status: varchar("status", { length: 50 }).default("active").notNull(), 
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const friendRequests = pgTable("friend_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  senderId: uuid("sender_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  receiverId: uuid("receiver_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), 
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  orderId: varchar("order_id", { length: 255 }).notNull(),
  paymentId: varchar("payment_id", { length: 255 }),
  signature: varchar("signature", { length: 255 }),
  amount: integer("amount").notNull(),
  gst: integer("gst").default(0).notNull(),
  currency: varchar("currency", { length: 10 }).default("INR").notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), 
  planId: varchar("plan_id", { length: 100 }).notNull(),
  invoiceNumber: varchar("invoice_number", { length: 100 }),
  purchaseDate: timestamp("purchase_date"),
  expiryDate: timestamp("expiry_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const leaderboard = pgTable("leaderboard", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  rank: integer("rank"),
  points: integer("points").default(0).notNull(),
  warriorPoints: integer("warrior_points").default(0).notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "cascade" }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const feedback = pgTable("feedback", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  message: text("message").notNull(),
  rating: integer("rating"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reports = pgTable("reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  reportedUserId: uuid("reported_user_id").references(() => users.id, { onDelete: "set null" }),
  itemType: varchar("item_type", { length: 100 }), 
  itemId: uuid("item_id"),
  reason: text("reason").notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), 
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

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

export const dailyStreak = pgTable("daily_streak", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).unique().notNull(),
  currentStreak: integer("current_streak").default(0).notNull(),
  maxStreak: integer("max_streak").default(0).notNull(),
  lastCompletedAt: timestamp("last_completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const pointsHistory = pgTable("points_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  amount: integer("amount").notNull(),
  source: varchar("source", { length: 50 }).notNull(), 
  referenceId: uuid("reference_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const warriorPointsHistory = pgTable("warrior_points_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  amount: integer("amount").notNull(),
  source: varchar("source", { length: 50 }).notNull(), 
  referenceId: uuid("reference_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const battleGenerationHistory = pgTable("battle_generation_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  prompt: text("prompt").notNull(),
  responseData: jsonb("response_data"),
  status: varchar("status", { length: 50 }).default("pending").notNull(), 
  battleId: uuid("battle_id").references(() => arenaBattles.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const generatedBattles = pgTable("generated_battles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "cascade" }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  content: jsonb("content").notNull(),
  levelNumber: integer("level_number"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  type: varchar("type", { length: 50 }).notNull(), 
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  referenceId: uuid("reference_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const adminLogs = pgTable("admin_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  adminId: uuid("admin_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  action: varchar("action", { length: 255 }).notNull(),
  targetTable: varchar("target_table", { length: 100 }),
  targetId: uuid("target_id"),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const multiplayerRooms = pgTable("multiplayer_rooms", {
  id: uuid("id").defaultRandom().primaryKey(),
  battleId: uuid("battle_id").references(() => arenaBattles.id, { onDelete: "cascade" }),
  categoryName: varchar("category_name", { length: 100 }).notNull(),
  difficulty: varchar("difficulty", { length: 50 }).default("medium").notNull(),
  status: varchar("status", { length: 50 }).default("waiting").notNull(), 
  currQuestionIndex: integer("curr_question_index").default(-1).notNull(),
  timerStartedAt: timestamp("timer_started_at"),
  membersLimit: integer("members_limit").default(2).notNull(),
  durationLimit: integer("duration_limit").default(120).notNull(), 
  questionCount: integer("question_count").default(5).notNull(),
  isFriendly: boolean("is_friendly").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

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

export const achievements = pgTable("achievements", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 100 }).unique().notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  icon: varchar("icon", { length: 100 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(), 
  threshold: integer("threshold").default(1).notNull(), 
  xpReward: integer("xp_reward").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userAchievements = pgTable("user_achievements", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  achievementId: uuid("achievement_id").references(() => achievements.id, { onDelete: "cascade" }).notNull(),
  unlockedAt: timestamp("unlocked_at").defaultNow().notNull(),
  progress: integer("progress").default(0).notNull(), 
});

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

export const contactMessages = pgTable("contact_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  subject: varchar("subject", { length: 500 }),
  message: text("message").notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), 
  ipAddress: varchar("ip_address", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const aiRequests = pgTable("ai_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  model: varchar("model", { length: 100 }).notNull(),
  prompt: text("prompt").notNull(),
  tokensUsed: integer("tokens_used"),
  latencyMs: integer("latency_ms"),
  status: varchar("status", { length: 50 }).default("pending").notNull(), 
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const aiResponses = pgTable("ai_responses", {
  id: uuid("id").defaultRandom().primaryKey(),
  requestId: uuid("request_id").references(() => aiRequests.id, { onDelete: "cascade" }).notNull(),
  responseData: jsonb("response_data"),
  rawText: text("raw_text"),
  parsedSuccessfully: boolean("parsed_successfully").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const invoices = pgTable("invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  paymentId: uuid("payment_id").references(() => payments.id, { onDelete: "cascade" }),
  invoiceNumber: varchar("invoice_number", { length: 100 }).unique().notNull(),
  planName: varchar("plan_name", { length: 100 }).notNull(),
  subtotal: integer("subtotal").notNull(), 
  gstAmount: integer("gst_amount").default(0).notNull(),
  totalAmount: integer("total_amount").notNull(),
  currency: varchar("currency", { length: 10 }).default("INR").notNull(),
  issuedAt: timestamp("issued_at").defaultNow().notNull(),
  dueAt: timestamp("due_at"),
  paidAt: timestamp("paid_at"),
  status: varchar("status", { length: 50 }).default("paid").notNull(), 
});

export const rateLimits = pgTable("rate_limits", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  action: varchar("action", { length: 100 }).notNull(), 
  count: integer("count").default(0).notNull(),
  windowStart: timestamp("window_start").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const errorLogs = pgTable("error_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  errorType: varchar("error_type", { length: 100 }).notNull(), 
  message: text("message").notNull(),
  stack: text("stack"),
  route: varchar("route", { length: 500 }),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const categoryProgress = pgTable("category_progress", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "cascade" }).notNull(),
  totalLevels: integer("total_levels").default(0).notNull(),
  completedLevels: integer("completed_levels").default(0).notNull(),
  bestScore: integer("best_score").default(0).notNull(),
  totalTimeSpent: integer("total_time_spent").default(0).notNull(), 
  lastPlayedAt: timestamp("last_played_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const battleHistory = pgTable("battle_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  battleType: varchar("battle_type", { length: 50 }).notNull(), 
  battleId: uuid("battle_id").notNull(),
  categoryName: varchar("category_name", { length: 100 }),
  difficulty: varchar("difficulty", { length: 50 }),
  score: integer("score").default(0).notNull(),
  maxScore: integer("max_score").default(0).notNull(),
  outcome: varchar("outcome", { length: 50 }), 
  timeSpentSeconds: integer("time_spent_seconds"),
  questionsTotal: integer("questions_total"),
  questionsCorrect: integer("questions_correct"),
  xpEarned: integer("xp_earned").default(0).notNull(),
  wpEarned: integer("wp_earned").default(0).notNull(),
  archivedAt: timestamp("archived_at").defaultNow().notNull(),
});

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
