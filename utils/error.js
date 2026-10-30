import { ERROR_CODES, HTTP_STATUS } from "@/constants";

/**
 * Custom application error class
 */
export class AppError extends Error {
  constructor(message, code = ERROR_CODES.INTERNAL_ERROR, statusCode = 500) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Create a typed AppError
 */
export const Errors = {
  unauthorized: (msg = "Unauthorized") => new AppError(msg, ERROR_CODES.UNAUTHORIZED, HTTP_STATUS.UNAUTHORIZED),
  forbidden: (msg = "Access denied") => new AppError(msg, ERROR_CODES.FORBIDDEN, HTTP_STATUS.FORBIDDEN),
  notFound: (msg = "Resource not found") => new AppError(msg, ERROR_CODES.NOT_FOUND, HTTP_STATUS.NOT_FOUND),
  validation: (msg = "Validation failed") => new AppError(msg, ERROR_CODES.VALIDATION_ERROR, HTTP_STATUS.BAD_REQUEST),
  rateLimit: (msg = "Too many requests") => new AppError(msg, ERROR_CODES.RATE_LIMIT_EXCEEDED, HTTP_STATUS.TOO_MANY_REQUESTS),
  quotaExceeded: (msg = "Quota exceeded") => new AppError(msg, ERROR_CODES.QUOTA_EXCEEDED, HTTP_STATUS.FORBIDDEN),
  paymentFailed: (msg = "Payment failed") => new AppError(msg, ERROR_CODES.PAYMENT_FAILED, HTTP_STATUS.BAD_REQUEST),
  aiFailed: (msg = "AI generation failed") => new AppError(msg, ERROR_CODES.AI_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR),
  internal: (msg = "Internal server error") => new AppError(msg, ERROR_CODES.INTERNAL_ERROR, HTTP_STATUS.INTERNAL_SERVER_ERROR),
};

/**
 * Log an error to console (extend with DB logging via errorLogs table)
 */
export async function logError({ error, route = "", userId = null, errorType = "api", metadata = {} }) {
  const message = error?.message || String(error);
  const stack = error?.stack || "";
  console.error("[ERROR]", errorType.toUpperCase(), "-", route, "-", message);

  // Non-blocking DB logging — import lazily to avoid circular dependency
  try {
    const { db } = await import("@/lib/db");
    const { schema } = await import("@/lib/db");
    await db.insert(schema.errorLogs).values({
      userId: userId || null,
      errorType,
      message: message.substring(0, 2000),
      stack: stack.substring(0, 5000),
      route: route.substring(0, 500),
      metadata,
    });
  } catch {
    // Silently fail — logging should never crash the app
  }
}

/**
 * Handle and format API route errors consistently
 */
export function handleApiError(error) {
  if (error instanceof AppError) {
    return { status: error.statusCode, body: { success: false, message: error.message, code: error.code } };
  }
  console.error("Unhandled API error:", error);
  return {
    status: 500,
    body: { success: false, message: "Internal server error", code: ERROR_CODES.INTERNAL_ERROR }
  };
}
