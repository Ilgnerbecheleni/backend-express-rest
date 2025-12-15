import { prisma } from "../../lib/prisma.js";
import { env } from "../../env.js";
import { hashPassword, verifyPassword, signAccessToken, randomToken, hashToken } from "../../lib/security.js";
import { sendMail } from "../../lib/mail.js";

const verifyEmailLink = (token) => `${env.appUrl}/auth/verify-email?token=${token}`;
const resetPasswordLink = (token) => `${env.appUrl}/reset-password?token=${token}`;

export async function register({ name, email, password }) {
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw Object.assign(new Error("Email already registered"), { status: 409 });

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
    select: { id: true, name: true, email: true, emailVerifiedAt: true },
  });

  const token = randomToken();
  await prisma.authToken.create({
    data: {
      userId: user.id,
      type: "VERIFY_EMAIL",
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
    },
  });

  await sendMail({
    to: user.email,
    subject: "Confirme seu e-mail",
    html: `
      <p>Olá, ${user.name}.</p>
      <p>Confirme seu e-mail clicando no link abaixo:</p>
      <p><a href="${verifyEmailLink(token)}">Confirmar e-mail</a></p>
      <p>Este link expira em 24 horas.</p>
    `,
  });

  return user;
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw Object.assign(new Error("Invalid credentials"), { status: 401 });

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) throw Object.assign(new Error("Invalid credentials"), { status: 401 });

  const token = signAccessToken({ sub: user.id, email: user.email });
  return { token, user: { id: user.id, name: user.name, email: user.email, emailVerifiedAt: user.emailVerifiedAt } };
}

export async function verifyEmail({ token }) {
  const row = await prisma.authToken.findFirst({
    where: { type: "VERIFY_EMAIL", tokenHash: hashToken(token), usedAt: null, expiresAt: { gt: new Date() } },
  });
  if (!row) throw Object.assign(new Error("Invalid or expired token"), { status: 400 });

  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { emailVerifiedAt: new Date() } }),
    prisma.authToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
  ]);

  return { ok: true };
}

export async function forgotPassword({ email }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { ok: true };

  const token = randomToken();
  await prisma.authToken.create({
    data: {
      userId: user.id,
      type: "RESET_PASSWORD",
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 1000 * 60 * 30),
    },
  });

  await sendMail({
    to: user.email,
    subject: "Redefinir senha",
    html: `
      <p>Olá, ${user.name}.</p>
      <p>Use o link abaixo para redefinir sua senha:</p>
      <p><a href="${resetPasswordLink(token)}">Redefinir senha</a></p>
      <p>Este link expira em 30 minutos.</p>
    `,
  });

  return { ok: true };
}

export async function resetPassword({ token, password }) {
  const row = await prisma.authToken.findFirst({
    where: { type: "RESET_PASSWORD", tokenHash: hashToken(token), usedAt: null, expiresAt: { gt: new Date() } },
  });
  if (!row) throw Object.assign(new Error("Invalid or expired token"), { status: 400 });

  const passwordHash = await hashPassword(password);

  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash } }),
    prisma.authToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
  ]);

  return { ok: true };
}
