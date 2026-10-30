import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;

// Create public generative AI helper interface
export const initGemini = () => {
  if (!apiKey) {
    console.warn("GEMINI_API_KEY is not defined in the environment variables.");
    return null;
  }
  
  try {
    return new GoogleGenerativeAI(apiKey);
  } catch (error) {
    console.error("Failed to initialize Google Gemini AI client:", error);
    return null;
  }
};

export const geminiClient = initGemini();
