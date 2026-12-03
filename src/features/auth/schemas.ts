import { z } from "zod";

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/constants";

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

export const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters`);

const currentPassword = z.string().min(1, "Enter your password").max(PASSWORD_MAX_LENGTH);

const confirmation = {
  check: (value: { password: string; confirmPassword: string }) =>
    value.password === value.confirmPassword,
  options: { message: "Passwords do not match", path: ["confirmPassword"] },
};

export const signInSchema = z.object({ email, password: currentPassword });

export const signUpSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email,
  password: newPassword,
});

export const emailOnlySchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine(confirmation.check, confirmation.options);

export const changePasswordSchema = z
  .object({ currentPassword, password: newPassword, confirmPassword: z.string() })
  .refine(confirmation.check, confirmation.options);

export const passwordOnlySchema = z.object({ password: currentPassword });

export const totpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export const backupCodeSchema = z.object({
  code: z.string().trim().min(6, "Enter a backup code").max(32),
});
