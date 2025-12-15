import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(150),
  password: z.string().min(6).max(100),
});

export const loginSchema = z.object({
  email: z.string().email().max(150),
  password: z.string().min(1).max(100),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email().max(150),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20),
  password: z.string().min(6).max(100),
});
