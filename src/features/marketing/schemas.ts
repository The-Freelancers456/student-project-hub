import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address").max(254));

/** Hidden from people. A value means an automated form filler. */
const website = z.string().max(200);

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80, "Use 80 characters or fewer"),
  email,
  message: z
    .string()
    .trim()
    .min(10, "Write at least 10 characters")
    .max(2000, "Use 2000 characters or fewer"),
  website,
});

export const newsletterSchema = z.object({ email, website });

export const newsletterTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

export type ContactInput = z.input<typeof contactSchema>;
export type NewsletterInput = z.input<typeof newsletterSchema>;
