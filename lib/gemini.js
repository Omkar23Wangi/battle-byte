import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;

export const initGemini = () => {
  if (!apiKey) {
    return null;
  }
  
  try {
    return new GoogleGenerativeAI(apiKey);
  } catch (error) {
    return null;
  }
};

export const geminiClient = initGemini();
