# NotifyMesh: Scalable Notification System

NotifyMesh is a production-grade, asynchronous notification system built with **Node.js**, **TypeScript**, and **RabbitMQ**. It is designed to handle high-volume notification delivery across multiple channels while ensuring reliability, observability, and user control.

## 🚀 Key Features

- **Asynchronous Architecture**: Decoupled API and Worker layers using RabbitMQ for high throughput.
- **Multi-Channel Support**: Extensible architecture for Email, In-App, and SMS notifications.
- **Smart Retries**: Automated retry mechanism with exponential backoff for failed deliveries.
- **User Preference Center**: Granular control for users to opt-in/out of specific channels or notification types.
- **Rate Limiting**: Redis-based protection to prevent spam (e.g., max 5 notifications per minute per user).
- **Persistence**: PostgreSQL + Prisma for tracking notification status (PENDING, SENT, FAILED).

## 🛠️ Tech Stack

- **Backend**: Node.js, Express, TypeScript
- **Queue/Broker**: RabbitMQ
- **Caching/Rate Limiting**: Redis
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Tooling**: Docker, ts-node-dev

## 🏗️ Architecture Diagram

```mermaid
graph TD
    User[Client/Other Services] -->|POST /api/notifications| API[Express API]
    API -->|Rate Limit Check| Redis[(Redis)]
    API -->|Preference Check| DB[(PostgreSQL)]
    API -->|Queue Job| RMQ[RabbitMQ]
    RMQ -->|Consume| Worker[Notification Worker]
    Worker -->|Send| Services[Email / In-App / SMS Services]
    Worker -->|Update Status| DB
```
