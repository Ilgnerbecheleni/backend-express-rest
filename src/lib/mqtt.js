import mqtt from "mqtt";
import { prisma } from "./prisma.js";

let client = null;

function safeJson(buf) {
  try {
    return JSON.parse(buf.toString("utf8"));
  } catch {
    return null;
  }
}

export function startMqtt() {
  if (client) return client;

  const url = process.env.MQTT_URL || "mqtt://127.0.0.1:1883";
  const username = process.env.MQTT_USERNAME || undefined;
  const password = process.env.MQTT_PASSWORD || undefined;

  client = mqtt.connect(url, {
    username,
    password,
    keepalive: 30,
    reconnectPeriod: 2000,
  });

  client.on("connect", () => {
    console.log("[mqtt] connected:", url);

    client.subscribe("users/+/devices/+/presence", (err) => {
      if (err) console.error("[mqtt] subscribe presence error:", err.message);
      else console.log("[mqtt] subscribed: users/+/devices/+/presence");
    });

    client.subscribe("users/+/devices/+/state", (err) => {
      if (err) console.error("[mqtt] subscribe state error:", err.message);
      else console.log("[mqtt] subscribed: users/+/devices/+/state");
    });
  });

  client.on("reconnect", () => console.log("[mqtt] reconnecting..."));
  client.on("close", () => console.log("[mqtt] closed"));
  client.on("error", (e) => console.error("[mqtt] error:", e?.message ?? e));

  client.on("message", async (topic, message) => {
    const payload = safeJson(message);
    if (!payload) return;

    try {
      // ✅ PRESENCE: users/<userId>/devices/<endpointId>/presence
      if (topic.endsWith("/presence")) {
        const base = topic.replace(/\/presence$/, "");
        const status = payload.status === "online" ? "online" : "offline";

        const device = await prisma.device.findFirst({
          where: { topicBase: base },
          select: { id: true },
        });
        if (!device) return;

        await prisma.device.update({
          where: { id: device.id },
          data: {
            online: status === "online",
            lastSeenAt: new Date(),
          },
        });

        return;
      }

      // ✅ STATE: atualiza lastSeenAt (e pode virar online também se quiser)
      if (topic.endsWith("/state")) {
        const base = topic.replace(/\/state$/, "");

        const device = await prisma.device.findFirst({
          where: { topicBase: base },
          select: { id: true, online: true },
        });
        if (!device) return;

        await prisma.device.update({
          where: { id: device.id },
          data: {
            lastSeenAt: new Date(),
            // opcional: se chegou state, consideramos online
            // online: true,
          },
        });

        return;
      }
    } catch (e) {
      console.error("[mqtt] message handler error:", e?.message ?? e);
    }
  });

  // ✅ job para “forçar offline” se ficar sem heartbeat
  setInterval(async () => {
    try {
      const cutoff = new Date(Date.now() - 90 * 1000); // 90s
      const r = await prisma.device.updateMany({
        where: { online: true, lastSeenAt: { lt: cutoff } },
        data: { online: false },
      });
      if (r.count > 0) console.log("[presence] forced offline:", r.count);
    } catch (e) {
      console.error("[presence] offline job error:", e?.message ?? e);
    }
  }, 60 * 1000);

  return client;
}

export function getMqttClient() {
  return client;
}
