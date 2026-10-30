import { GoogleGenAI } from "@google/generative-ai";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq } from "drizzle-orm";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const AIService = {
  /**
   * Generates a custom Battle structure from Gemini 1.5-flash with a 3-retry validation loop
   */
  async generateBattle({ userId, categoryName, difficulty, questionCount }) {
    if (!userId || !categoryName || !difficulty) throw new Error("Missing parameters for custom AI generation");

    const prompt = `Generate a quiz battle in JSON format for the category "${categoryName}" with difficulty "${difficulty}". 
    Create exactly ${questionCount} questions. 
    The response must be a single stringified JSON object matching the following structure:
    {
      "title": "A short engaging title for the battle",
      "description": "A description of what concepts this battle covers",
      "questions": [
        {
          "questionText": "The actual question text",
          "questionType": "MCQ",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctAnswer": "Option A",
          "explanation": "Brief explanation of why this answer is correct",
          "points": 10,
          "estimatedTimeLimit": 30
        }
      ]
    }
    Return ONLY raw JSON, do not wrap in markdown quotes. Ensure the JSON is well-formed.`;

    const modelName = "gemini-1.5-flash";
    const startTime = Date.now();

    // 1. Insert request audit capture
    const [requestRecord] = await db.insert(schema.aiRequests).values({
      userId,
      model: modelName,
      prompt,
      status: "pending",
    }).returning();

    let retryCount = 0;
    const maxRetries = 3;
    let rawText = "";
    let data;

    while (retryCount < maxRetries) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        rawText = result.response.text();

        // Standardize clean JSON parsing
        const cleanJsonStr = rawText
          .replace(/^```json/i, "")
          .replace(/```$/i, "")
          .trim();

        data = JSON.parse(cleanJsonStr);

        // Validation: Verify essential schemas 
        if (!data.title || !data.questions || !Array.isArray(data.questions) || data.questions.length === 0) {
          throw new Error("Missing required JSON structural components");
        }

        break;
      } catch (err) {
        retryCount++;
        console.warn(`Gemini parsing retry count ${retryCount} failed:`, err);
        if (retryCount >= maxRetries) {
          const totalLatency = Date.now() - startTime;
          await db.update(schema.aiRequests)
            .set({
              status: "failed",
              errorMessage: err.message,
              latencyMs: totalLatency,
              updatedAt: new Date(),
            })
            .where(eq(schema.aiRequests.id, requestRecord.id));
          
          throw new Error(`AI generated response format invalid after ${maxRetries} loops.`);
        }
      }
    }

    const latency = Date.now() - startTime;

    // Save outputs successfully
    await db.update(schema.aiRequests)
      .set({
        status: "success",
        latencyMs: latency,
        updatedAt: new Date(),
      })
      .where(eq(schema.aiRequests.id, requestRecord.id));

    await db.insert(schema.aiResponses).values({
      requestId: requestRecord.id,
      responseData: data,
      rawText: rawText.substring(0, 10000),
      parsedSuccessfully: true,
    });

    return data;
  }
};
