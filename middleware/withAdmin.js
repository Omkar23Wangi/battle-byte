import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { errorResponse } from "@/utils/response";
import { HTTP_STATUS } from "@/constants";

/**
 * Next.js API Route wrapper to enforce user.role === 'admin'
 */
export function withAdmin(handler) {
  return async (request, context) => {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return errorResponse("Unauthorized access: Sign in required", HTTP_STATUS.UNAUTHORIZED);
    }

    const user = await db.query.users.findFirst({
      where: eq(schema.users.clerkId, clerkId),
    });

    if (!user || user.role !== "admin") {
      return errorResponse("Forbidden: Administrator access required", HTTP_STATUS.FORBIDDEN);
    }

    request.user = user;
    return handler(request, context);
  };
}
