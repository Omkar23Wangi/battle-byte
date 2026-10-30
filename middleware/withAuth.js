import { auth } from "@clerk/nextjs/server";
import { errorResponse } from "@/utils/response";
import { HTTP_STATUS } from "@/constants";

/**
 * Next.js API Route wrapper to enforce Clerk Authentication
 */
export function withAuth(handler) {
  return async (request, context) => {
    const { userId } = await auth();
    if (!userId) {
      return errorResponse("Unauthorized access: Sign in required", HTTP_STATUS.UNAUTHORIZED);
    }
    request.clerkId = userId;
    return handler(request, context);
  };
}
