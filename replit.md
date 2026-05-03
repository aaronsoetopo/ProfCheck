# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## ProfCheck App (`artifacts/profcheck`)

React + Vite SPA with wouter routing. Multi-page architecture with 4 routes:

### Routes
- `/` — Home: search form + feature cards → navigates to `/professor?...` after fetch
- `/professor` — Professor result page: 3-tab layout (Overview / Reviews / Strategy)
- `/compare` — Compare search: two autocomplete rows → navigates to `/compare/result`
- `/compare/result` — Compare result: 3-tab layout (Verdict / Side by Side / Strategy)

### Architecture
- **Global state**: `src/lib/store.tsx` — React Context holding professor data, compare data, student profile
- **Theme**: `src/lib/theme.tsx` — dark/light mode toggle, persisted to `localStorage` key `pc-theme`
- **Data flow**: Home fetches via `useSummarizeProfessor`, stores in context, navigates; pages re-fetch from URL params on reload
- **Router**: wouter v3 (`<Router base={import.meta.env.BASE_URL}>`)
- **Theme toggling**: `data-theme="dark"|"light"` on `<html>`, CSS vars override in `[data-theme="light"]`
- **Page transitions**: `.page-enter` CSS class (fadeIn + translateY animation)

### Key Files
- `src/App.tsx` — Routes + ThemeProvider + StoreProvider + QueryClientProvider
- `src/index.css` — Tailwind + dark/light theme CSS variables + page transition animations
- `src/lib/types.ts` — Shared TypeScript types (ProfData, StudentProfile, etc.)
- `src/lib/store.tsx` — Global store context
- `src/lib/theme.tsx` — Theme context
- `src/components/navbar.tsx` — Persistent navbar with theme toggle
- `src/components/professor-autocomplete.tsx` — RMP autocomplete input
- `src/components/student-profile-panel.tsx` — Collapsible personalization panel
- `src/pages/home.tsx` — Home/search page
- `src/pages/professor.tsx` — Professor result page (self-contained, 3-tab)
- `src/pages/compare.tsx` — Compare search page
- `src/pages/compare-result.tsx` — Compare result page (3-tab)

### API Server (`artifacts/api-server`)
Express server on port 8080. Routes:
- `POST /api/summarize` — Main professor AI summary (RMP + Groq llama-3.3-70b-versatile)
- `POST /api/study-plan` — Study plan generation
- `POST /api/compare-verdict` — Compare verdict
- `GET /api/autocomplete?q=...&uni=...` — Professor name autocomplete from RMP
