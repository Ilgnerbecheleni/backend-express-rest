import dotenv from "dotenv";
dotenv.config();

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

export const env = {
  port: Number(process.env.PORT ?? 3001),
  databaseUrl: required("DATABASE_URL"),
  jwt: {
    accessSecret: required("JWT_ACCESS_SECRET"),
    expiresIn: process.env.JWT_EXPIRES_IN ?? "15m",
  },
  appUrl: required("APP_URL"),
  smtp: {
    host: required("SMTP_HOST"),
    port: Number(required("SMTP_PORT")),
    user: required("SMTP_USER"),
    pass: required("SMTP_PASS"),
    fromName: required("SMTP_FROM_NAME"),
    fromEmail: required("SMTP_FROM_EMAIL"),
  },
  mqtt: {
    url: required("MQTT_URL"),
    username: process.env.MQTT_USERNAME ?? "",
    password: process.env.MQTT_PASSWORD ?? "",
    clientId: process.env.MQTT_CLIENT_ID ?? "backend-api",
  }
};
