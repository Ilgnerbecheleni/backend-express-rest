import express from "express";
import cors from "cors";
import morgan from "morgan";
import { authRouter } from "./modules/auth/auth.routes.js";
import { devicesRouter } from "./modules/devices/devices.routes.js";
import { authRequired } from "./modules/middleware/auth.middleware.js";
import { startMqtt } from "./lib/mqtt.js"; // ✅ ADD

export function buildApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan("dev"));

  app.get("/health", (req, res) => res.json({ ok: true }));

  app.use("/auth", authRouter);
  app.use("/devices", authRequired, devicesRouter);

  // ✅ START MQTT (presence + state listener)
  startMqtt();

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ message: "Internal error" });
  });

  return app;
}
