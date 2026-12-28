# Numero

A competitive brain-game arena featuring **Maths**, **Puzzle**, **Memory**, and **Logic** challenges with server-authoritative validation, adaptive bot duels, and automatic answer submission. Built as a TypeScript monorepo targeting Web, iOS, and Android.

![TypeScript](https://img.shields.io/badge/TypeScript-Monorepo-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Expo](https://img.shields.io/badge/Frontend-Expo%2052%20%7C%20React%20Native-000020?style=flat-square&logo=expo&logoColor=white)
![Express](https://img.shields.io/badge/Backend-Express%205%20%7C%20Prisma-0F172A?style=flat-square&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL%2016%20%7C%20Redis%207-4169E1?style=flat-square&logo=postgresql&logoColor=white)

## Key Features

- **Eight playable games across four categories:** Dedicated Maths, Puzzle, Memory, and Logic sections with category filtering and round review.
- **Auto-Lock submission (enabled by default):** Instant auto-submit on completed puzzle, selection, and memory inputs, plus a `900ms` debounced auto-lock bar on numeric keypad games. Toggleable anytime between **Auto** and **Manual** from the header or match HUD.
- **Server-authoritative gameplay:** Deterministic seeded round generation, backend scoring and validation, and an `assertNoAnswerLeak` guard preventing answers from reaching clients before a round ends.
- **Bot duels and practice mode:** Compete against **Rookie**, **Tactician**, or **Ace** bots or train solo with PostgreSQL-persisted match history and post-match explanations.
- **3D UI with 2D Eco mode:** Interactive Three.js / React Three Fiber mascot (**Nume**), countdown, and victory scenes, with a low-graphics / reduced-motion **2D Eco** fallback for low-end devices.

## Games

| Category | Game | Format | Rounds | Timer | Auto-Lock |
| :--- | :--- | :--- | :---: | :---: | :--- |
| Maths | Pulse Arithmetic | Rapid arithmetic, squares, percentages & missing operands | 6 | 12s | Keypad debounce (`900ms`) |
| Maths | Target Sum | Select signed tiles matching the target sum | 5 | 18s | Instant on exact match |
| Puzzle | Grid Slide | Arrange scrambled tiles into `1–8` order | 3 | 35s | Instant on solve |
| Puzzle | Path Link | Connect matching pairs on a `4×4` grid without crossing | 3 | 30s | Instant when all pairs connect |
| Memory | Echo Matrix | Memorize and replay flashing grid cells | 5 | 18s | Instant on final required tile |
| Memory | Cipher Flash | Recall details from a disappearing digit code | 5 | 16s | Keypad debounce (`900ms`) |
| Logic | Rule Breaker | Identify sequence patterns or the odd one out | 5 | 16s | Instant on option selection |
| Logic | Balance Scale | Solve symbolic weight equations | 5 | 20s | Keypad debounce (`900ms`) |

## Project Structure

```text
Numero/
├── frontend/   # @numera/app — Expo 52, React Native, Web, Three.js / R3F
├── backend/    # @numera/server — Express 5, Prisma, PostgreSQL, Redis
├── shared/     # @numera/shared — Shared types, Zod schemas, Elo, XP, scoring & guards
└── docker-compose.yml
```

## Quick Start

**Prerequisites:** Node.js 22+, pnpm 12+ (`corepack enable`), and PostgreSQL 16 (via Docker Compose or a hosted Postgres URL).

```bash
# 1. Configure environment variables
cp .env.example .env

# 2. Start PostgreSQL & Redis (optional if using hosted Postgres)
pnpm db:up

# 3. Install dependencies, build shared package, and set up the database
pnpm install
pnpm --filter @numera/shared build
pnpm --filter @numera/server db:generate
pnpm --filter @numera/server db:push
pnpm --filter @numera/server db:seed

# 4. Start backend (http://localhost:4000) and frontend (http://localhost:8081)
pnpm dev:backend
pnpm dev:frontend
```

> **Low-end PC note:** Docker Desktop is optional. Redis fails gracefully when unavailable (`backend/src/config/redis.ts`), so you can point `DATABASE_URL` in `.env` at a free hosted PostgreSQL database (such as Neon or Supabase) and enable **2D Eco** mode in the app header to minimize CPU/GPU usage.

### Checks

```bash
pnpm typecheck
pnpm test
```

## API Overview

Base URL: `http://localhost:4000`

| Method | Endpoint | Description |
| :---: | :--- | :--- |
| `GET` | `/health` | PostgreSQL and Redis health status |
| `GET` | `/api/v1/games` | List all 8 games across 4 categories |
| `GET` | `/api/v1/matches?limit=12` | Fetch recent persisted matches |
| `POST` | `/api/v1/matches` | Start a new match (`PRACTICE` or `BOT`) |
| `GET` | `/api/v1/matches/:matchId` | Retrieve active match state (answer-free) |
| `POST` | `/api/v1/matches/:matchId/submit` | Submit and verify a round answer |
| `GET` | `/api/v1/matches/:matchId/review` | View completed match results and explanations |

## Roadmap

- [x] Separated `frontend/`, `backend/`, and `shared/` monorepo architecture
- [x] All 8 playable games across Maths, Puzzle, Memory, and Logic
- [x] Global Auto-Lock submission (default ON with Manual toggle)
- [x] Adaptive bot duels, PostgreSQL persistence, match review, and 2D Eco mode
- [ ] User accounts (Guest, Google/Apple) and real-time 1v1 ranked duels (Socket.IO)
- [ ] Friends, challenges, group rooms, streaks, quests, badges, and leaderboards
- [ ] Weekly contests, clubs, coaching insights, monetization, and admin tools

## Repository

Source code: [github.com/garvghildiyal-lab/Numero](https://github.com/garvghildiyal-lab/Numero)
