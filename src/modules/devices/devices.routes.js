import express from "express";
import * as service from "./devices.service.js";

export const devicesRouter = express.Router();

// GET /devices
devicesRouter.get("/", async (req, res) => {
  const devices = await service.listDevices(req.user.sub);
  res.json({ devices });
});

// POST /devices
devicesRouter.post("/", async (req, res) => {
  const { name, endpointId } = req.body || {};
  if (!name || !endpointId) return res.status(400).json({ message: "name and endpointId are required" });

  const device = await service.createDevice(req.user.sub, { name, endpointId });
  res.status(201).json(device);
});

// PATCH /devices/:id
devicesRouter.patch("/:id", async (req, res) => {
  try {
    const updated = await service.updateDevice(req.user.sub, req.params.id, req.body || {});
    res.json(updated);
  } catch (e) {
    res.status(e.status ?? 500).json({ message: e.message ?? "Error" });
  }
});

// DELETE /devices/:id
devicesRouter.delete("/:id", async (req, res) => {
  try {
    const result = await service.deleteDevice(req.user.sub, req.params.id);
    res.json(result);
  } catch (e) {
    res.status(e.status ?? 500).json({ message: e.message ?? "Error" });
  }
});

// POST /devices/:id/outputs/:ch/toggle
devicesRouter.post("/:id/outputs/:ch/toggle", async (req, res) => {
  try {
    const ch = Number(req.params.ch);
    await service.toggleOutput(req.user.sub, req.params.id, ch);
    res.json({ ok: true });
  } catch (e) {
    res.status(e.status ?? 500).json({ message: e.message ?? "Error" });
  }
});
