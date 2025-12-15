import { z } from "zod";

export const createDeviceSchema = z.object({
  name: z.string().min(2).max(60),
  endpointId: z.string().min(2).max(80),
});

export const setOutputSchema = z.object({
  state: z.boolean(),
});

export const channelParamSchema = z.object({
  ch: z.coerce.number().int().min(1).max(3),
});

export const updateDeviceSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  endpointId: z.string().min(2).max(80).optional(),
});