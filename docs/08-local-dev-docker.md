# Local Dev Docker

## Goal

Make the project runnable locally with one command after scaffold.

## Required Files

The coding agent should create:

- `docker-compose.yml`
- `.env.example`
- Optional `Dockerfile` after NestJS scaffold exists.

## docker-compose.yml Target

```yaml
services:
  mongo:
    image: mongo:7
    container_name: productpulse-mongo
    ports:
      - "27017:27017"
    volumes:
      - mongo_data:/data/db

  redis:
    image: redis:7-alpine
    container_name: productpulse-redis
    ports:
      - "6379:6379"
    command: ["redis-server", "--appendonly", "yes"]
    volumes:
      - redis_data:/data

volumes:
  mongo_data:
  redis_data:
```

## .env.example Target

```env
NODE_ENV=development
PORT=3000

MONGODB_URI=mongodb://localhost:27017/productpulse

REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=

COLLECTOR_DAILY_CRON=0 6 * * *
SCORING_DAILY_CRON=30 6 * * *
ALERT_DAILY_CRON=0 7 * * *

COLLECTOR_MAX_CONCURRENCY=2
COLLECTOR_REQUEST_DELAY_MS=1500
COLLECTOR_TIMEOUT_MS=20000

APP_TIMEZONE=Asia/Bangkok
```

## package.json Scripts Target

```json
{
  "scripts": {
    "start:dev": "nest start --watch",
    "build": "nest build",
    "test": "jest",
    "test:e2e": "jest --config ./test/jest-e2e.json",
    "lint": "eslint \"src/**/*.ts\" \"test/**/*.ts\"",
    "docker:up": "docker compose up -d",
    "docker:down": "docker compose down",
    "docker:logs": "docker compose logs -f"
  }
}
```

## Local Run Flow

1. Copy `.env.example` to `.env`.
2. Run `npm run docker:up`.
3. Run `npm install`.
4. Run `npm run start:dev`.
5. Open `http://localhost:3000/health`.

## Seed Flow

The agent should create a seed script after models exist:

```bash
npm run seed:fixtures
```

Expected behavior:

- Load fixture raw records.
- Normalize fixture products.
- Create snapshots across multiple dates.
- Run scoring.
- Produce top opportunities without live crawling.

## Notes For Windows

- Avoid shell-specific commands in npm scripts when possible.
- Use Node scripts for seed/reset tasks.
- Do not require WSL for MVP.

