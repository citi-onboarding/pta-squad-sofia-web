# DistriLux Order Portal — Web

The web app of the DistriLux order portal. It runs in the browser and talks
only to the portal API (`pta-squad-sofia-api`), never directly to the ERP.

Today the home page shows whether the portal API is reachable ("API online"
or "API fora do ar"). Business screens (login, orders) come in the next
sprints.

## Requirements

- Node.js 22.12 or later
- pnpm 12 or later (enable it with `corepack enable`)
- The portal API running locally (see "Run locally", step 2)
- Docker, to run the API and for container validation

## Run locally

1. **Install dependencies and create your environment file**

   ```bash
   pnpm install --frozen-lockfile
   cp .env.example .env
   ```

   On Windows PowerShell, use `Copy-Item .env.example .env`. The default
   `VITE_API_URL=http://localhost:3001` already points to the local API.

2. **Start the portal API**

   In the `pta-squad-sofia-api` repository, follow its README. In short:

   ```bash
   docker compose up -d --build
   ```

   Check it at [http://localhost:3001/health/live](http://localhost:3001/health/live).
   It must answer `{"status":"ok"}`.

3. **Start the web app**

   ```bash
   pnpm dev
   ```

   Open [http://localhost:5173](http://localhost:5173). The home page shows
   "API online" when the API is reachable.

4. **Run the tests**

   ```bash
   pnpm test
   ```

   Tests simulate the API with MSW, so they do not need the API running.

## Troubleshooting

| Symptom                                                | Fix                                                                                                                                                                                |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The home page shows "API fora do ar"                   | Check that the API is running (`docker ps`) and that `/health/live` answers. The API's `CORS_ORIGINS` must include `http://localhost:5173`.                                        |
| `pnpm dev` fails because port 5173 is used             | Vite uses a fixed port. Stop the other process using it, then run `pnpm dev` again.                                                                                                |
| `pnpm format:check` flags almost every file on Windows | Git converted line endings to CRLF. Run `git config core.autocrlf false`, `git config core.eol lf`, `git restore .`, and then `pnpm skills:sync`. Commit or stash your work first. |
| Commands are slow or files are locked                  | Keep the repository outside OneDrive or other synced folders, for example in `C:\dev`.                                                                                             |

## Architecture

```text
src/app       Router, providers, routes, and application composition
    ↓
src/features  Independent business capabilities
    ↓
src/shared    Domain-independent infrastructure and primitives
```

ESLint enforces the direction. Features cannot import other features, and
shared code cannot import app or feature code. Import concrete modules
directly instead of creating `index.ts` barrels.

Read [docs/architecture.md](docs/architecture.md) for the rules and
[docs/boilerplate-guide.md](docs/boilerplate-guide.md) for the complete
Portuguese guide.

## Environment

All frontend environment values are public and embedded during `vite build`:

| Variable        | Default                 | Purpose                        |
| --------------- | ----------------------- | ------------------------------ |
| `VITE_APP_NAME` | `Vite Boilerplate`      | Browser title and display name |
| `VITE_APP_URL`  | `http://localhost:5173` | Public application URL         |
| `VITE_API_URL`  | `http://localhost:3001` | Portal API base URL (no path)  |

Never store secrets in `VITE_*` variables. The ERP key lives only in the
API's server environment (PRD RN-14).

## API and server state

The app layer creates the API client once, in `src/app/api-client.ts`, and
passes it to the features that need it:

```ts
export const { apiClient, session } = createPortalSession({ ... });
```

Every call of `apiClient` carries the access token of the session and renews it
when needed. Never create another client in a screen.

Features validate API responses with Zod and expose TanStack Query options
while keeping the API client injectable. See
`src/features/api-connectivity/` for an example.

## Sign-in and routes

Everything except `/entrar` needs a session. The access token lives only in
memory and the refresh token only in the tab's session storage, so each new tab
asks to sign in. The session is renewed only when a call needs it, never by a
timer. Read [ADR-0008](docs/adr/0008-portal-session.md).

### How to register a new route

1. In `src/app/route-access.ts`, find the route of your task, or add it, with the
   roles that may open it. Every role outside the list sees "Você não tem acesso
   a esta página" at the same address.
2. Write the screen in `src/app/routes/` or in your feature, and add it to
   `screens` in `createRoutes` (`src/app/router.tsx`).
3. Set `ready: true` on the route. Until then, allowed roles see "Esta página
   ainda não está disponível".
4. For a menu item, give the route `menu: { label, as: "item" }`. The sidebar and
   the tab bar read it; an icon for the path goes in
   `src/app/routes/menu-icon.tsx`.
5. In the screen, use `useSessionUser()` from `src/app/session-user.ts` to know
   who is signed in, and the `apiClient` the app passes to call the API.
6. Add a row for the route to the tests in `src/app/route-access.test.ts`.

The protection in the portal only hides pages: the API checks the role again on
every call.

## Design system

Tokens are in `src/shared/styles/globals.css`, with the names of `DESIGN.md`;
change both together. Shared components are in `src/shared/ui/`. In screens, use
only the tokens, never a color or size code.

Run `pnpm dev` and open
[http://localhost:5173/design-system](http://localhost:5173/design-system) to see
every piece and state. The page does not exist in the production build, so
`pnpm test:e2e` starts two servers: the production build on port 4173 and Vite on
port 4174 for the showcase.

The end-to-end tests simulate the API in the browser (`e2e/support/`), so they
need no backend; CI runs them on every pull request.
`e2e/real-api.spec.ts` runs only against the real API with the seed accounts:
set `E2E_API=real` and `E2E_SEED_PASSWORD` in the terminal, and allow
`http://127.0.0.1:4173` in the API's `CORS_ORIGINS` for that run.

## Commands

| Command                   | Purpose                                                          |
| ------------------------- | ---------------------------------------------------------------- |
| `pnpm dev`                | Start Vite on port 5173                                          |
| `pnpm build`              | Type-check and create `dist`                                     |
| `pnpm preview`            | Preview `dist` on port 4173                                      |
| `pnpm test`               | Run the unit tests                                               |
| `pnpm verify`             | Type-check, lint, test, and validate specs and skills            |
| `pnpm format:check`       | Check formatting with Prettier                                   |
| `pnpm test:coverage`      | Run coverage gates                                               |
| `pnpm test:e2e`           | Run Chromium and axe (production build and showcase)             |
| `pnpm gen:feature <name>` | Generate a feature with API, query options, component, and tests |
| `pnpm skills:sync`        | Regenerate the Claude Code mirror of the CITi agent skills       |

## Agent skills

The CITi workflow skills live in `.agents/skills/citi-*`, which is their only
authored copy. Codex reads that directory directly. Claude Code discovers
skills only under `.claude/skills/`, so the repository generates a mirror
there.

That mirror is generated output and is not committed. `pnpm install`
produces it through `prepare`. Edit the skills in `.agents/skills/`, never in
the mirror — `pnpm skills:check` fails when the two diverge.

## Static delivery and Docker

The production build is a static SPA. The included Nginx configuration:

- serves generated assets from `dist`;
- falls back to `index.html` for browser routes;
- caches hashed assets for one year;
- exposes `/health.json` with caching disabled.

`/health.json` only confirms that the web files are being served. The home
page status checks the portal API itself.

```bash
docker build -t distrilux-web .
docker run --rm -p 3000:8080 distrilux-web
```
