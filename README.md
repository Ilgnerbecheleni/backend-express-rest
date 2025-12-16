# 🔌 MQTT Hub API — Backend REST + MQTT

Backend Node.js responsável por **autenticação de usuários**, **gestão de dispositivos IoT** e **controle de saídas via MQTT**.  
Projetado para ser consumido por **aplicações web, mobile e dashboards**.

---

## 📌 Visão Geral

Este backend centraliza toda a lógica do sistema:

- Autenticação com JWT
- Cadastro e gerenciamento de dispositivos
- Controle de **3 saídas por dispositivo**
- Comunicação com dispositivos via **MQTT (EMQX)**
- API REST simples e previsível para frontend

O frontend **não acessa MQTT diretamente** — tudo passa pela API.

---

## 🧱 Arquitetura

Frontend (Web / Mobile)
        |
        | HTTP (REST + JWT)
        v
Backend Node.js (Express + Prisma)
        |
        | MQTT
        v
EMQX MQTT Broker
        |
        | MQTT
        v
ESP32 / ESP8266 (3 saídas)

---

## 🚀 Tecnologias

- Node.js 20
- Express
- Prisma ORM
- MySQL
- JWT
- MQTT (EMQX)
- PM2

---

## 🌐 Base URL

Produção:
https://api.mqtthub.online

---

## 🔐 Autenticação

### Login
POST /auth/login

Body:
{
  "email": "user@email.com",
  "password": "123456"
}

Resposta:
{
  "accessToken": "jwt_token",
  "user": {
    "id": "user_id",
    "email": "user@email.com"
  }
}

Use o token:
Authorization: Bearer <token>

---

## 📦 Devices

### Listar devices
GET /devices

Resposta:
{
  "devices": [
    {
      "id": "device_id",
      "name": "Sala",
      "endpointId": "AA:BB:CC:DD:EE:FF",
      "topicBase": "users/<userId>/devices/<endpointId>",
      "online": true,
      "lastSeenAt": "2025-12-16T02:40:00Z",
      "outputs": {
        "ch1": false,
        "ch2": true,
        "ch3": false
      }
    }
  ]
}

---

### Criar device
POST /devices

{
  "name": "Quarto",
  "endpointId": "AA:BB:CC:DD:EE:11"
}

---

### Atualizar device
PATCH /devices/:id

{
  "name": "Quarto Principal"
}

---

### Excluir device
DELETE /devices/:id

---

## 🔘 Controle de Saídas

Cada device possui 3 saídas fixas.

POST /devices/:id/outputs/:ch/toggle

Exemplo:
POST /devices/abc123/outputs/1/toggle

Resposta:
{
  "ok": true,
  "outputs": {
    "ch1": true,
    "ch2": false,
    "ch3": false
  }
}

---

## 📡 MQTT

Base:
users/<userId>/devices/<endpointId>

Command:
.../cmd

State:
.../state

---

## ⚙️ Variáveis de Ambiente

PORT=3001
DATABASE_URL=mysql://ilgner:Ilgner%40123456@localhost:3306/iot
MQTT_URL=mqtt://broker.mqtthub.online:1883
MQTT_USERNAME=ilgner
MQTT_PASSWORD=123456

---

## ▶️ Rodar em Produção

pm2 start src/server.js --name mqtthub-api
pm2 save
pm2 startup

---

## 👨‍💻 Para Frontend

- Consuma REST
- Gerencie JWT
- Use `online` e `outputs` para UI
- MQTT é transparente

---

Projeto pronto para uso real em automação e IoT.
