# Tech Stack

## Backend

| What | Tool | Why this over alternatives |
|---|---|---|
| Runtime | **Node.js** (LTS) | You already know it. Fast enough for a single-user app. |
| Framework | **Express** | Minimal, no magic. You control the middleware pipeline. |
| Language | **TypeScript** | Catches dumb bugs at compile time. Worth the 5 min setup cost. |
| Database | **PostgreSQL** | Relational data (problems → reviews → tags) fits naturally. Rock solid. |
| ORM | **Drizzle** (`drizzle-orm` + `drizzle-kit` + `pg`) | Schema-in-TypeScript, SQL-like queries, lightweight. Migrations via drizzle-kit. Closer to SQL than Prisma without losing types. |
| Cache | **Redis** | In-memory key-value store for search caching. Simple `get/set/del`, nothing fancy. |
| Auth | **jsonwebtoken** + **bcrypt** | JWT for stateless auth, bcrypt for password hashing. No OAuth needed for a single-user app. |
| Validation | **Zod** | Schema validation at API boundary. Works great with TypeScript — you get runtime validation AND type inference from one schema. |
| Testing | **Vitest** | Fast, TS-native, Jest-compatible API. SM-2 pure function tests live here. |

## Frontend

| What | Tool | Why this over alternatives |
|---|---|---|
| Framework | **React** (Vite) | You know React. Vite gives instant HMR and fast builds. No Next.js needed — this is a SPA, not an SEO-critical site. |
| Language | **TypeScript** | Same as backend. Shared types between front and back if needed. |
| Styling | **Tailwind CSS** | Utility-first, no context switching to CSS files. Mobile-first classes built in (`sm:`, `md:`, etc.). |
| HTTP client | **Axios** | Interceptors for JWT attachment and global error handling. Slightly nicer API than raw fetch for this use case. |
| Charts | **Recharts** | Lightweight, React-native charting. Enough for the heatmap and difficulty breakdown charts. |
| State (auth) | **React Context** | Global auth state (token, userId). Simple, rarely changes, no library needed. |
| State (server data) | **TanStack Query (React Query)** | Handles fetching, caching, invalidation, optimistic updates, and refetch-on-focus. Building this by hand with useReducer would be reinventing a worse version. |
| PWA | **Vite PWA plugin** | Generates service worker and manifest. Handles caching strategy config without writing SW boilerplate by hand. |

## Infrastructure

| What | Tool | Why |
|---|---|---|
| Containerization | **Docker + Docker Compose** | One `docker-compose up` runs Postgres + Redis + backend + frontend locally. Matches the PRD's portability requirement. |
| Deployment | **Railway** | Free tier, supports Docker, Postgres, and Redis as managed services. Zero DevOps overhead. |
| Version control | **Git + GitHub** | Obviously. |

## Dev Tools

| What | Tool |
|---|---|
| Linting | ESLint + Prettier |
| API testing | Thunder Client (VS Code) or curl |
| DB inspection | Drizzle Studio (`drizzle-kit studio`) |

## What's NOT in the stack (and why)

- **Next.js** — SSR/SSG adds complexity with no benefit. This is a personal SPA, not a content site that needs SEO.
- **Redux / Zustand** — Overkill state management for 4 entities and 1 user.
- **Prisma** — Heavier client/runtime; Drizzle keeps schema as TypeScript and stays closer to SQL for analytics aggregations.
- **MongoDB** — Problems, reviews, and tags have clear relationships. Relational DB is the right fit.
- **GraphQL** — REST covers every query pattern here. No complex nested fetches that would justify it.
- **Passport.js** — Heavy auth middleware for a single `POST /login` route. Raw jwt + bcrypt is simpler and more transparent.
