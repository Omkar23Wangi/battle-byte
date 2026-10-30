import { relations } from "drizzle-orm";
import {
  users,
  profiles,
  categories,
  levels,
  soloBattles,
  arenaBattles,
  battleQuestions,
  battleAnswers,
  battleAttempts,
  payments,
  notifications,
  achievements,
  userAchievements,
  userSettings,
  contactMessages,
  aiRequests,
  aiResponses,
  invoices,
  rateLimits,
  errorLogs,
  categoryProgress,
  battleHistory,
} from "./schema";

export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(profiles, {
    fields: [users.id],
    references: [profiles.userId],
  }),
  settings: one(userSettings, {
    fields: [users.id],
    references: [userSettings.userId],
  }),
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
  user: one(users, {
    fields: [profiles.userId],
    references: [users.id],
  }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  levels: many(levels),
  arenaBattles: many(arenaBattles),
  categoryProgress: many(categoryProgress),
}));

export const levelsRelations = relations(levels, ({ one, many }) => ({
  category: one(categories, {
    fields: [levels.categoryId],
    references: [categories.id],
  }),
  soloBattles: many(soloBattles),
}));

export const soloBattlesRelations = relations(soloBattles, ({ one, many }) => ({
  level: one(levels, {
    fields: [soloBattles.levelId],
    references: [levels.id],
  }),
  questions: many(battleQuestions),
}));

export const arenaBattlesRelations = relations(arenaBattles, ({ one, many }) => ({
  challenger: one(users, {
    fields: [arenaBattles.challengerId],
    references: [users.id],
    relationName: "challenger",
  }),
  opponent: one(users, {
    fields: [arenaBattles.opponentId],
    references: [users.id],
    relationName: "opponent",
  }),
  winner: one(users, {
    fields: [arenaBattles.winnerId],
    references: [users.id],
    relationName: "winner",
  }),
  createdBy: one(users, {
    fields: [arenaBattles.createdById],
    references: [users.id],
    relationName: "createdBy",
  }),
  questions: many(battleQuestions),
  attempts: many(battleAttempts),
}));

export const battleQuestionsRelations = relations(battleQuestions, ({ one, many }) => ({
  soloBattle: one(soloBattles, {
    fields: [battleQuestions.soloBattleId],
    references: [soloBattles.id],
  }),
  arenaBattle: one(arenaBattles, {
    fields: [battleQuestions.arenaBattleId],
    references: [arenaBattles.id],
  }),
  answers: many(battleAnswers),
}));

export const battleAnswersRelations = relations(battleAnswers, ({ one }) => ({
  question: one(battleQuestions, {
    fields: [battleAnswers.questionId],
    references: [battleQuestions.id],
  }),
}));

export const battleAttemptsRelations = relations(battleAttempts, ({ one }) => ({
  user: one(users, {
    fields: [battleAttempts.userId],
    references: [users.id],
  }),
  arenaBattle: one(arenaBattles, {
    fields: [battleAttempts.battleId],
    references: [arenaBattles.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  user: one(users, {
    fields: [payments.userId],
    references: [users.id],
  }),
  invoice: one(invoices, {
    fields: [payments.invoiceNumber],
    references: [invoices.invoiceNumber],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  user: one(users, {
    fields: [invoices.userId],
    references: [users.id],
  }),
  payment: one(payments, {
    fields: [invoices.paymentId],
    references: [payments.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

export const achievementsRelations = relations(achievements, ({ many }) => ({
  userAchievements: many(userAchievements),
}));

export const userAchievementsRelations = relations(userAchievements, ({ one }) => ({
  user: one(users, {
    fields: [userAchievements.userId],
    references: [users.id],
  }),
  achievement: one(achievements, {
    fields: [userAchievements.achievementId],
    references: [achievements.id],
  }),
}));

export const userSettingsRelations = relations(userSettings, ({ one }) => ({
  user: one(users, {
    fields: [userSettings.userId],
    references: [users.id],
  }),
}));

export const contactMessagesRelations = relations(contactMessages, ({ one }) => ({
  user: one(users, {
    fields: [contactMessages.userId],
    references: [users.id],
  }),
}));

export const aiRequestsRelations = relations(aiRequests, ({ one, many }) => ({
  user: one(users, {
    fields: [aiRequests.userId],
    references: [users.id],
  }),
  responses: many(aiResponses),
}));

export const aiResponsesRelations = relations(aiResponses, ({ one }) => ({
  request: one(aiRequests, {
    fields: [aiResponses.requestId],
    references: [aiRequests.id],
  }),
}));

export const rateLimitsRelations = relations(rateLimits, ({ one }) => ({
  user: one(users, {
    fields: [rateLimits.userId],
    references: [users.id],
  }),
}));

export const errorLogsRelations = relations(errorLogs, ({ one }) => ({
  user: one(users, {
    fields: [errorLogs.userId],
    references: [users.id],
  }),
}));

export const categoryProgressRelations = relations(categoryProgress, ({ one }) => ({
  user: one(users, {
    fields: [categoryProgress.userId],
    references: [users.id],
  }),
  category: one(categories, {
    fields: [categoryProgress.categoryId],
    references: [categories.id],
  }),
}));

export const battleHistoryRelations = relations(battleHistory, ({ one }) => ({
  user: one(users, {
    fields: [battleHistory.userId],
    references: [users.id],
  }),
}));
