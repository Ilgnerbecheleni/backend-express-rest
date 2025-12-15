import express from "express";
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from "./auth.schemas.js";
import * as service from "./auth.service.js";

export const authRouter = express.Router();

function validate(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Validation error", issues: parsed.error.issues });
    req.validated = parsed.data;
    next();
  };
}

authRouter.post("/register", validate(registerSchema), async (req, res) => {
  try {
    const user = await service.register(req.validated);
    res.status(201).json({ user });
  } catch (e) {
    res.status(e.status ?? 500).json({ message: e.message ?? "Error" });
  }
});

authRouter.post("/login", validate(loginSchema), async (req, res) => {
  try {
    const result = await service.login(req.validated);
    res.json(result);
  } catch (e) {
    res.status(e.status ?? 500).json({ message: e.message ?? "Error" });
  }
});

authRouter.get("/verify-email", async (req, res) => {
  try {
    const token = String(req.query.token ?? "");
    if (!token) return res.status(400).send("Missing token");
    await service.verifyEmail({ token });
    res.send("Email confirmado com sucesso. Você já pode voltar ao app.");
  } catch (e) {
    res.status(e.status ?? 500).send(e.message ?? "Error");
  }
});

authRouter.post("/forgot-password", validate(forgotPasswordSchema), async (req, res) => {
  try {
    const result = await service.forgotPassword(req.validated);
    res.json(result);
  } catch (e) {
    res.status(e.status ?? 500).json({ message: e.message ?? "Error" });
  }
});

authRouter.post("/reset-password", validate(resetPasswordSchema), async (req, res) => {
  try {
    const result = await service.resetPassword(req.validated);
    res.json(result);
  } catch (e) {
    res.status(e.status ?? 500).json({ message: e.message ?? "Error" });
  }
});
