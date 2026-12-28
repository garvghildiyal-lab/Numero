<div align="center">

# ⚡ NUMERO

**Competitive Brain-Game Arena — Maths · Puzzle · Memory · Logic**

Server-verified duels, adaptive bots, smart **Auto-Lock** submission, and a **Neon Arena 3D** UI built for Web, iOS, and Android.

<p>
  <img src="https://img.shields.io/badge/Games-8%20Playable-22D3EE?style=for-the-badge" alt="8 Playable Games" />
  <img src="https://img.shields.io/badge/Auto--Lock-Enabled%20by%20Default-34D399?style=for-the-badge" alt="Auto-Lock Enabled" />
  <img src="https://img.shields.io/badge/UI-3D%20%2B%202D%20Eco-A78BFA?style=for-the-badge" alt="3D and 2D Eco" />
  <img src="https://img.shields.io/badge/TypeScript-Monorepo-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript Monorepo" />
</p>

<p>
  <img src="https://img.shields.io/badge/Frontend-Expo%2052%20%7C%20React%20Native-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/3D-Three.js%20%7C%20R3F-049EF4?style=flat-square&logo=three.js&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/Backend-Express%205%20%7C%20Prisma-0F172A?style=flat-square&logo=express&logoColor=white" alt="Express and Prisma" />
  <img src="https://img.shields.io/badge/DB-PostgreSQL%2016%20%7C%20Redis%207-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL and Redis" />
</p>

[🎮 Games](#-4-sections--8-playable-games) ·
[⚡ Auto-Lock](#-smart-auto-lock) ·
[📁 Structure](#-monorepo-structure) ·
[🚀 Quick Start](#-quick-start) ·
[🪶 Low-End Mode](#-running-on-a-low-end-pc) ·
[🔌 API](#-api-endpoints) ·
[🗺 Roadmap](#-roadmap)

</div>

---

## ✨ Highlights

- **4 Dedicated Sections · 8 Playable Games** — Full category-true gameplay across **Maths**, **Puzzle**, **Memory**, and **Logic** with category filtering from the Arena home screen.
- **Smart Auto-Lock (ON by Default)** — Instant auto-submission across puzzle/selection/memory games and an animated debounced auto-lock on numeric keypad games, switchable anytime via the **Auto / Manual** HUD toggle.
- **Neon Arena 3D + 2D Eco Mode** — Tactile raised 3D buttons & keypad, tilting game cards, lazy-loaded React Three Fiber mascot (**Nume**) with front-facing idle sway, 3D countdown, and victory trophy scenes — plus a one-tap **2D Eco / Reduced-Motion** fallback.
- **Server-Authoritative & Cheat-Safe** — Deterministic seeded round generation, server-side answer validation & scoring, and a runtime `assertNoAnswerLeak` guard ensuring answers never reach clients before round end.
- **Bot Duels & Practice Mode** — Battle **Rookie**, **Tactician**, or **Ace** adaptive bots, or play solo practice, with live PostgreSQL match history and full post-match explanations.

---

## 🎮 4 Sections · 8 Playable Games

| Section | Game | What You Do | Rounds | Timer | Auto-Lock Behavior |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Maths** | **Pulse Arithmetic** | Rapid-fire arithmetic, squares, percentages & missing operands | 6 | 12s | Debounced keypad auto-lock (`900ms`) |
| **Maths** | **Target Sum** | Pick signed tiles summing exactly to the target | 5 | 18s | Instant submit on exact target match |
| **Puzzle** | **Grid Slide** | Slide scrambled tiles into `1–8` formation | 3 | 35s | Instant submit when solved |
| **Puzzle** | **Path Link** | Connect matching letter pairs on a `4×4` grid without crossing | 3 | 30s | Instant submit when all pairs link |
| **Memory** | **Echo Matrix** | Memorize flashing tiles, then replay after blackout | 5 | 18s | Instant submit on final required tile |
| **Memory** | **Cipher Flash** | Remember a disappearing digit code and answer recall prompts | 5 | 16s | Debounced keypad auto-lock (`900ms`) |
| **Logic** | **Rule Breaker** | Spot the sequence progression or odd one out | 5 | 16s | Instant submit on option tap |
| **Logic** | **Balance Scale** | Deduce unknown symbolic weights from compact equations | 5 | 20s | Debounced keypad auto-lock (`900ms`) |

---

## ⚡ Smart Auto-Lock

Auto-Lock is **ON by default** and persisted locally via `useSettingsStore` (`AsyncStorage`).

- **One-tap toggle** in both the Arena top bar (`Auto-Lock` / `Manual`) and the active match HUD (`Auto` / `Manual`).
- **Zero-answer-leak keypad auto-lock (`Keypad3D`)**: typing a digit triggers a smooth `900ms` animated progress bar (`Auto-locking answer…`). Typing another digit or pressing backspace resets the timer, clearing cancels it, and `LOCK IN NOW` / `Enter` submits immediately.
- **Instant puzzle/memory lock**: `Target Sum`, `Grid Slide`, `Path Link`, `Echo Matrix`, and `Rule Breaker` submit synchronously the moment a complete input is entered — with double-submit guards on every view.
- **Manual fallback**: toggling **Auto-Lock** off restores explicit `LOCK IN` / `Submit Moves` buttons across all 8 games.

---

## 📁 Monorepo Structure

```text
Numero/
├── frontend/                  # @numera/app — Expo 52 + React Native + Web client
│   ├── app/                   # Expo Router screens (index.tsx Arena, match.tsx Gameplay)
│   └── src/
│       ├── design/            # Neon Arena UI (Button3D, Keypad3D, TiltCard, haptics, tokens)
│       ├── features/game/     # Interactive views for all 8 games + Auto-Lock support
│       ├── services/          # API client (auto-resolves localhost / same-origin host)
│       ├── store/             # Zustand settings store (Auto-Lock, 2D Eco, sound, haptics)
│       └── three/             # Lazy-loaded R3F 3D Nume mascot, countdown & victory scenes
│
├── backend/                   # @numera/server — Node.js + Express 5 + Prisma + Redis
│   ├── prisma/                # PostgreSQL schema & seed script
│   └── src/
│       ├── config/            # Env validation (Zod), Prisma client, graceful Redis client
│       ├── games/             # Seeded generators, validators & adaptive Bot AI
│       ├── services/          # Server-authoritative match lifecycle & review gating
│       └── app.ts             # REST API endpoints & health probe
│
├── shared/                    # @numera/shared — Pure TypeScript shared package
│   └── src/                   # Game catalog, types, Zod schemas, Elo, XP, scoring & guards
│
├── docker-compose.yml         # Optional local PostgreSQL 16 + Redis 7
├── pnpm-workspace.yaml        # Workspace: shared, backend, frontend
└── .env.example               # Environment template (never commit .env)
```

---

## 🛠 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Expo ~52, Expo Router 4, React Native 0.76, React Native Web, TypeScript, Zustand, Reanimated, Three.js + React Three Fiber, Lucide Icons |
| **Backend** | Node.js 22+, Express 5, Prisma 6, Zod, Helmet, CORS, ioredis, TSX, Vitest |
| **Data & Infra** | PostgreSQL 16, Redis 7 (optional at runtime — fails gracefully), Docker Compose |
| **Shared** | Pure TypeScript contracts, Elo rating math, XP/level/streak logic, round scoring, `assertNoAnswerLeak` |

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 22+**
- **pnpm 12+** (`corepack enable`)
- **PostgreSQL 16** (via Docker Compose or a free cloud Postgres URL)

### 1. Configure Environment
```bash
cp .env.example .env
```

### 2. Start Databases (Docker)
```bash
pnpm db:up
```

### 3. Install, Build & Prepare Database
```bash
pnpm install
pnpm --filter @numera/shared build
pnpm --filter @numera/server db:generate
pnpm --filter @numera/server db:push
pnpm --filter @numera/server db:seed
```

### 4. Run Backend & Frontend
```bash
# Terminal 1 — API Server (http://localhost:4000)
pnpm dev:backend

# Terminal 2 — Expo Web / Mobile (http://localhost:8081)
pnpm dev:frontend
```

> Legacy aliases `pnpm dev:server` and `pnpm dev:app` also remain supported.

### Tests & Typecheck
```bash
pnpm typecheck
pnpm test
```

---

## 🪶 Running on a Low-End PC

You **don't need Docker Desktop** to develop or test Numera:
- **Skip Redis locally** — `ensureRedisConnected()` in `backend/src/config/redis.ts` catches connection errors gracefully without crashing the server.
- **Use a free cloud PostgreSQL URL** (e.g. Neon or Supabase) in `.env` as `DATABASE_URL` instead of running Postgres + WSL2 locally.
- **Enable `2D Eco` mode** in the Arena top bar (or match HUD) to turn off Three.js/WebGL rendering and save CPU/GPU.

---

## 🔌 API Endpoints

Base URL: `http://localhost:4000`

| Method | Endpoint | Purpose |
| :---: | :--- | :--- |
| `GET` | `/health` | Live PostgreSQL & Redis health check |
| `GET` | `/api/v1/games` | Full catalog of all 8 games across 4 categories |
| `GET` | `/api/v1/matches?limit=12` | Recent matches persisted in PostgreSQL |
| `POST` | `/api/v1/matches` | Start a new match in any game (`PRACTICE` or `BOT`) |
| `POST` | `/api/v1/matches/pulse` | Start a Pulse Arithmetic match |
| `GET` | `/api/v1/matches/:matchId` | Fetch active match state (strictly answer-free payload) |
| `POST` | `/api/v1/matches/:matchId/submit` | Submit & server-verify a round answer |
| `GET` | `/api/v1/matches/:matchId/review` | Post-match review with correct answers & explanations |

---

## 🗺 Roadmap

- [x] **Core Arena & Monorepo** — Separate `frontend/`, `backend/`, and `shared/` workspace packages, Neon Arena 3D + 2D Eco mode, **Nume** 3D mascot, and PostgreSQL persistence.
- [x] **All 8 Playable Games** — Maths (`Pulse Arithmetic`, `Target Sum`), Puzzle (`Grid Slide`, `Path Link`), Memory (`Echo Matrix`, `Cipher Flash`), and Logic (`Rule Breaker`, `Balance Scale`).
- [x] **Smart Auto-Lock** — Persisted global `Auto / Manual` toggle with instant submission and animated keypad auto-lock across every section.
- [x] **Bot Duels & Match Review** — `Rookie`, `Tactician`, and `Ace` adaptive bots with full post-match explanations and `assertNoAnswerLeak` protection.
- [ ] **Accounts & Live 1v1 Ranked** — Guest/Google/Apple auth and real-time Socket.IO duels with reconnect/forfeit handling.
- [ ] **Social & Retention** — Friends, challenges, group rooms, daily quests, streaks, badges, and leaderboards.
- [ ] **Contests, Clubs & Coaching** — Weekly contests, clubs, insights, and post-match coaching.
- [ ] **Monetization, Admin & AI Creator** — Test-mode store, admin console, and moderated template-based creator tools.

---

<div align="center">

Built with ⚡ for fast minds — **[garvghildiyal-lab/Numero](https://github.com/garvghildiyal-lab/Numero)**

</div>
