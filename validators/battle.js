import { z } from "zod";
import { DIFFICULTIES, QUESTION_TYPES } from "@/constants";

export const createBattleSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(255, "Title too long"),
  description: z.string().max(1000, "Description too long").optional(),
  categoryName: z.string().min(1, "Category is required").max(100),
  difficulty: z.enum(["easy", "medium", "hard", "insane"], { errorMap: () => ({ message: "Invalid difficulty" }) }),
  membersLimit: z.coerce.number().int().min(2, "Min 2 players").max(4, "Max 4 players").default(2),
  durationLimit: z.coerce.number().int().min(30, "Min 30 seconds").max(600, "Max 600 seconds").default(120),
  questionCount: z.coerce.number().int().min(1, "Min 1 question").max(20, "Max 20 questions").default(5),
  isFriendly: z.boolean().optional().default(false),
});

export const submitAnswerSchema = z.object({
  roomId: z.string().uuid("Invalid room ID"),
  questionIndex: z.coerce.number().int().min(0),
  answer: z.string().min(1, "Answer cannot be empty").max(5000, "Answer too long"),
  timeTakenMs: z.coerce.number().int().min(0).optional(),
});

export const battleFilterSchema = z.object({
  categoryName: z.string().max(100).optional(),
  difficulty: z.enum(["easy", "medium", "hard", "insane"]).optional(),
  status: z.enum(["waiting", "live", "completed", "cancelled"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export const generateBattleSchema = z.object({
  battleTitle: z.string().min(3, "Title required").max(255, "Title too long"),
  categoryName: z.string().min(1, "Category required").max(100),
  difficulty: z.enum(["easy", "medium", "hard", "insane"]),
  durationLimit: z.coerce.number().int().min(30).max(600),
  questionCount: z.coerce.number().int().min(1).max(15),
  membersLimit: z.coerce.number().int().min(2).max(4),
});
