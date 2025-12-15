import { env } from "./env.js";
import { buildApp } from "./app.js";
import { prisma } from "./lib/prisma.js";
import { startMqtt } from "./lib/mqtt.js";

const app = buildApp();

async function main() {
  await prisma.$connect();
  console.log("[db] connected");

  startMqtt();

  app.listen(env.port, () => {
    console.log(`[http] listening on http://localhost:${env.port}`);
  });
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});
