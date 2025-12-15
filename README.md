# Backend Express + MySQL + Prisma + Zod + MQTT (3 saídas por device)

Feito para o seu app mobile REST (sem MQTT no mobile).

## Setup rápido
```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

## Endpoints
- POST /auth/register
- POST /auth/login
- GET  /auth/verify-email?token=...
- POST /auth/forgot-password
- POST /auth/reset-password

Protegidos (Bearer token):
- GET  /devices
- POST /devices
- POST /devices/:id/outputs/:ch/set   (ch = 1..3)
- POST /devices/:id/outputs/:ch/toggle

## MQTT
- cmd:   users/<userId>/devices/<endpointId>/cmd
- state: users/<userId>/devices/<endpointId>/state
