# Stellar — Personal Study Operating System

Local-first, AI-powered academic command center: focus tracking, AI tutoring with RAG, spaced repetition, task planning, calendar, analytics, social.

## Monorepo Structure

- `apps/web` — React 19 + TypeScript + Vite + Tailwind CSS + shadcn/ui
- `apps/server` — Hono API server + better-sqlite3
- `apps/desktop` — Tauri 2 + Rust shell
- `packages/core` — Pure TypeScript domain models, selectors, business logic (no I/O)
- `packages/db` — Database adapters (SQLite, Postgres, Mongo) via Drizzle ORM
- `packages/ai` — AI provider registry, RAG pipeline, streaming, workflows

## Architecture Decisions

- **Local-first**: All data works offline in SQLite. Cloud sync is additive.
- **Feature modules**: Each feature is self-contained in `features/<name>/` with its own components, hooks, types.
- **Storage adapters**: `packages/db` exports a `StorageAdapter` interface. SQLite is default, Postgres/Mongo are optional.
- **AI providers**: Multi-provider registry (OpenAI, Anthropic, DeepSeek, Gemini, Ollama). Provider secrets stored in OS keychain (Tauri) or separate table (server).
- **Security**: Parameterized SQL only, input validation via Zod at API boundaries, prompt injection defense, scrypt password hashing, optional AES-256 encryption at rest.

## Coding Conventions

- TypeScript strict mode, no `any` — use `unknown` + type guards
- Named exports only (no default exports)
- One component/module per file, max ~300 lines
- JSDoc on all exported functions
- Event handlers named `handleX`
- Feature-based directory organization
- Parameterized SQL queries only
- Zod validation at every API boundary
