import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { RateLimitService } from "@/services/rate-limit.service";
import { errorResponse } from "@/utils/response";
import { HTTP_STATUS } from "@/constants";

/**
 * Next.js API Route wrapper to enforce action-based rate-limits via database
 */
export function withRateLimit(action) {
  return (handler) => {
    return async (request, context) => {
      const { userId: clerkId } = await auth();
      if (!clerkId) {
        return errorResponse("Unauthorized access: Sign in required", HTTP_STATUS.UNAUTHORIZED);
      }

      const user = await db.query.users.findFirst({
        where: eq(schema.users.clerkId, clerkId),
      });

      if (!user) {
        return errorResponse("User account not integrated", HTTP_STATUS.NOT_FOUND);
      }

      try {
        await RateLimitService.checkRateLimit(user.id, action);
      } catch (err) {
        return errorResponse(err.message, HTTP_STATUS.TOO_MANY_REQUESTS);
      }

      request.user = user;
      return handler(request, context);
    };
  };
}
