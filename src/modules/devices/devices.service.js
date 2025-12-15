import { prisma } from "../../lib/prisma.js";
import { getMqttClient } from "../../lib/mqtt.js";

export async function listDevices(userId) {
  const devices = await prisma.device.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { outputs: true },
  });

  return devices.map((d) => ({
    id: d.id,
    name: d.name,
    endpointId: d.endpointId,
    topicBase: d.topicBase,
    online: d.online,
    lastSeenAt: d.lastSeenAt,
    outputs: d.outputs
      ? { ch1: d.outputs.ch1, ch2: d.outputs.ch2, ch3: d.outputs.ch3 }
      : { ch1: false, ch2: false, ch3: false },
  }));
}

export async function createDevice(userId, { name, endpointId }) {
  const topicBase = `users/${userId}/devices/${endpointId}`;

  const device = await prisma.device.create({
    data: {
      userId,
      name,
      endpointId,
      topicBase,
      outputs: { create: { ch1: false, ch2: false, ch3: false } },
    },
    include: { outputs: true },
  });

  return {
    id: device.id,
    name: device.name,
    endpointId: device.endpointId,
    topicBase: device.topicBase,
    online: device.online,
    lastSeenAt: device.lastSeenAt,
    outputs: {
      ch1: device.outputs?.ch1 ?? false,
      ch2: device.outputs?.ch2 ?? false,
      ch3: device.outputs?.ch3 ?? false,
    },
  };
}

export async function updateDevice(userId, deviceId, data) {
  const device = await prisma.device.findFirst({ where: { id: deviceId, userId } });
  if (!device) throw Object.assign(new Error("Device not found"), { status: 404 });

  const nextEndpointId = data.endpointId ?? device.endpointId;
  const nextTopicBase = `users/${userId}/devices/${nextEndpointId}`;

  const updated = await prisma.device.update({
    where: { id: device.id },
    data: {
      ...(data.name ? { name: data.name } : {}),
      ...(data.endpointId
        ? {
            endpointId: data.endpointId,
            topicBase: nextTopicBase,
            online: false,
            lastSeenAt: null,
          }
        : {}),
    },
    include: { outputs: true },
  });

  return {
    id: updated.id,
    name: updated.name,
    endpointId: updated.endpointId,
    topicBase: updated.topicBase,
    online: updated.online,
    lastSeenAt: updated.lastSeenAt,
    outputs: updated.outputs
      ? { ch1: updated.outputs.ch1, ch2: updated.outputs.ch2, ch3: updated.outputs.ch3 }
      : { ch1: false, ch2: false, ch3: false },
  };
}

export async function deleteDevice(userId, deviceId) {
  const device = await prisma.device.findFirst({ where: { id: deviceId, userId } });
  if (!device) throw Object.assign(new Error("Device not found"), { status: 404 });

  await prisma.device.delete({ where: { id: device.id } });
  return { ok: true };
}

export async function toggleOutput(userId, deviceId, channelRaw) {
  const channel = Number(channelRaw);

  if (![1, 2, 3].includes(channel)) {
    throw Object.assign(new Error("Invalid channel"), { status: 400 });
  }

  const device = await prisma.device.findFirst({
    where: { id: deviceId, userId },
    include: { outputs: true },
  });

  if (!device) throw Object.assign(new Error("Device not found"), { status: 404 });

  const current = device.outputs
    ? { ch1: !!device.outputs.ch1, ch2: !!device.outputs.ch2, ch3: !!device.outputs.ch3 }
    : { ch1: false, ch2: false, ch3: false };

  const next = { ...current };
  if (channel === 1) next.ch1 = !current.ch1;
  if (channel === 2) next.ch2 = !current.ch2;
  if (channel === 3) next.ch3 = !current.ch3;

  // 1) persiste no banco
  await prisma.outputState.upsert({
    where: { deviceId: device.id },
    create: { deviceId: device.id, ch1: next.ch1, ch2: next.ch2, ch3: next.ch3 },
    update: { ch1: next.ch1, ch2: next.ch2, ch3: next.ch3 },
  });

  // 2) publica comando MQTT
  const client = getMqttClient();
  if (client?.connected) {
    const cmdTopic = `${device.topicBase}/cmd`;
    const payload = JSON.stringify({
      type: "set_output",
      channel,
      state: channel === 1 ? next.ch1 : channel === 2 ? next.ch2 : next.ch3,
      ts: Date.now(),
    });

    client.publish(cmdTopic, payload, { qos: 0 }, (err) => {
      if (err) console.error("[mqtt] publish error:", err.message);
    });
  } else {
    console.warn("[mqtt] not connected, command not sent");
    // Se você quiser falhar quando MQTT não estiver disponível, descomente:
    // throw Object.assign(new Error("MQTT not connected"), { status: 503 });
  }

  return {
    ok: true,
    outputs: next,
  };
}
