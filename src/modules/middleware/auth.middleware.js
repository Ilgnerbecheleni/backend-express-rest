import { verifyAccessToken } from "../../lib/security.js";

export function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const parts = header.split(" ");
  const token = parts.length === 2 ? parts[1] : null;
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const payload = verifyAccessToken(token);
    req.user = payload; // { sub, email }
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
}
