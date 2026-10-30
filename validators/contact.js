import { z } from "zod";

export const contactFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name too long"),
  email: z.string().email("Invalid email address").max(255, "Email too long"),
  subject: z.string().max(200, "Subject too long").optional(),
  message: z.string().min(10, "Message must be at least 10 characters").max(2000, "Message too long"),
});
