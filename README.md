# Numera

Competitive brain-game arena built with Expo + React Native + TypeScript (iOS, Android, Web), Node.js + Express + Socket.IO, PostgreSQL + Prisma, Redis, Reanimated, and lazy-loaded React Three Fiber 3D scenes.

## Monorepo Layout

- `/shared` — Pure TypeScript contracts, Zod schemas, Elo rating math, XP/streak logic, round scoring, game catalog, and security guards (`assertNoAnswerLeak`).
- `/backend` — Node.js + Express + Prisma (PostgreSQL) + Redis backend (`@numera/server`). Server-authoritative question generation, validation, scoring, and match review gating.
- `/frontend` — Expo + React Native + TypeScript client (`@numera/app`) with the **Neon Arena** 3D design system, tactile raised 3D buttons/keypad, tilting game cards, lazy-loaded R3F 3D mascot (**Nume**), countdown, and victory trophy scenes, plus Low-Graphics / Reduced-Motion 2D mode.

## Prerequisites

- Node.js 22+
- pnpm 12+
- Docker (for local PostgreSQL 16 and Redis 7)

## Local Setup

1. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
   (Never commit `.env` or secrets.)

2. Start PostgreSQL and Redis:
   ```bash
   pnpm db:up
   ```

3. Install dependencies, build `@numera/shared`, generate Prisma client, push schema, and seed:
   ```bash
   pnpm install
   pnpm --filter @numera/shared build
   pnpm --filter @numera/server db:generate
   pnpm --filter @numera/server db:push
   pnpm --filter @numera/server db:seed
   ```

4. Run backend server:
   ```bash
   pnpm dev:backend
   ```

5. Run Expo Web (or scan QR for iOS/Android):
   ```bash
   pnpm dev:frontend
   ```

## Tests & Checks

```bash
pnpm typecheck
pnpm test
```

## Milestone Status

- **M1 (Current):** Monorepo, Docker Compose (Postgres + Redis), `/shared` contracts, Neon Arena 3D design system (with 2D Eco / Reduced-Motion mode), and **Pulse Arithmetic** (server-generated Practice + Bot Duel + post-match review).
- **M2:** Accounts (Guest, Google/Apple) + Live Ranked 1v1 duels (Socket.IO, 10s reconnect/forfeit).
- **M3:** Friends, online presence, 60s challenges, rematch, group rooms, activity feed, block & report.
- **M4:** All 8 launch games across Math/Puzzle/Memory/Logic, XP/levels/streaks/freezes/daily/quests/badges, Global/Country/Friends leaderboards.
- **M5:** Weekly contests, clubs (no open chat), notifications, insights & match coaching.
- **M6:** Test-mode monetization, admin console, safe template-based AI creator with moderation.
