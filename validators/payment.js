import { z } from "zod";

export const createOrderSchema = z.object({
  planId: z.enum(["basic", "pro", "advanced"], { errorMap: () => ({ message: "Invalid plan selected" }) }),
  amount: z.coerce.number().int().min(1, "Amount must be positive"),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1, "Order ID required"),
  razorpay_payment_id: z.string().min(1, "Payment ID required"),
  razorpay_signature: z.string().min(1, "Signature required"),
  planId: z.enum(["basic", "pro", "advanced"]),
});
