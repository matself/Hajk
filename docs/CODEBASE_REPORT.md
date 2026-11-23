# Hajk Codebase Report

_Snapshot generated 2026-11-23 (regenerated from scratch against the current `develop` tree; the previous snapshot was dated 2026-07-07 and had drifted — notably on the Client's UI kit version and on how strictly its TypeScript is enforced). Architecture, dependencies, and orphaned-code findings will drift as the code changes; re-derive from source rather than trusting this indefinitely._

## 1. Architecture Overview

Monorepo with three independently-managed apps, no shared workspace tooling:

| | Backend | Client | Admin |
|---|---|---|---|
| Framework | Express 5 | React 19 | React 16.13 |
| Build | ESM, no bundler (`shx cp` to `dist/`) | Vite 7 | Create React App 3 (`react-scripts`) |
| Language | JS (ESM) | Mostly JS/JSX (376 files) with TS enabled (28 `.ts`/`.tsx` files); `tsconfig.json` sets `strict: true` but also `allowJs: true` + `checkJs: false`, so the strictness only bites new `.ts`/`.tsx` code, not the existing JS | JS + TS 3.9 present but unenforced (`jsconfig.json` only sets `baseUrl`) |
| Linting | ESLint 9 (flat config) + Prettier | ESLint 9 (flat config) + Prettier | Prettier 2.7 only, no ESLint |
| Maps | — | OpenLayers 10 (+ `ol-pmtiles` for the fork's PMTiles layer type) | OpenLayers 5 |
| UI kit | — | **MUI v9** (`@mui/material` etc.) | Material-UI v4 (`@material-ui/*`) + Ant Design 4 |

## 2. Libraries in Use

**Backend** (`apps/backend/package.json`): Express 5, `express-openapi-validator` (OpenAPI schema validation), `helmet`, `cors`, `compression`, `cookie-parser` (signs the fork's admin-password session cookie — see §4), `log4js`, `dotenv`, `activedirectory2`, `fast-xml-parser`, `http-proxy-middleware` (backs the fork's WMS/WMTS auth proxies and the various Lantmäteriet proxies), `write-excel-file` (Fir report export).

**Client** (`apps/client/package.json`): React 19, OpenLayers 10, `ol-pmtiles`, MUI v9/Emotion, `@mui/x-data-grid`, `@turf/boolean-point-on-line`/`buffer`/`transform-translate`/`union` (geometry ops), `@nieuwlandgeo/sldreader` (SLD styling), `proj4`, `@dnd-kit/*` (drag-drop), `react-event-observer` (pub/sub), `intro.js`/`intro.js-react` (onboarding tours), `@libpdf/core`, `xlsx`, `jszip`, `qrcode`, `x2js`, `react-markdown`+`remark-gfm`+`rehype-raw`, `motion` (animation), `@barbapapazes/plausible-tracker` (analytics), `load-google-maps-api`, `mapillary-js`, `react-color`, `react-horizontal-scrolling-menu`, `react-modal-sheet`, `react-number-format`, `react-rnd`, `react-scroll`, `notistack`, `file-saver`, `uuid`.

**Admin** (`apps/admin/package.json`): React 16, OpenLayers 5, Material-UI v4, Ant Design 4, `backbone` + `jquery`/`jquery-sortable` (legacy MVC layer for admin's data models), `draft-js` + plugins/import/export (rich text editor for informative documents), `react-smooth-dnd`, `react-modal`, `x2js`.

## 3. Design Principles / Conventions

- **Material Design** mandated via MUI, stated in CONTRIBUTING.md.
- **Client**: TypeScript is `strict: true` for the `.ts`/`.tsx` files that exist (28 of them), but `allowJs`+`checkJs: false` means the ~376 `.js`/`.jsx` files are not type-checked at all — "strict TypeScript" is not an accurate blanket description of the codebase, only of new TS code. ESLint 9 flat config enforces React Hooks rules, `jsx-a11y` accessibility rules, Prettier-as-lint-rule; `prop-types` present as a dependency but TS interfaces are preferred for new code.
- **Backend**: ESLint 9 with `eslint-plugin-n` (Node-specific correctness), layered architecture: `router.js` → `controllers/` (thin handlers) → `services/` (business logic) → `common/` (Express setup: helmet, CORS, compression, OpenAPI validation, log4js) → `common/middlewares/` and `apis/v2/middlewares/` (cross-cutting concerns and the outbound proxies).
- **Admin**: no linting; legacy patterns tolerated per AGENTS.md ("no major refactors unless specifically tasked").
- **Client plugin architecture**: each plugin under `apps/client/src/plugins/<Name>/` follows a **Model/View/Observer** trio — an entry component instantiates a plain-JS `Model` class (private fields, e.g. `#map`, `#app`) and a `localObserver` (from `react-event-observer`) for pub/sub messaging between Model and View; the View is a functional component calling `props.model.method()` directly. Plugins self-register by directory name added to `AVAILABLE_TOOLS` (`apps/client/src/constants.js`) and `appConfig.json`'s `availableTools`, loaded dynamically by `AppModel`'s plugin loader. There are 31 plugin directories today (30 registered tools + the `Template` scaffold); `Search` is also in `AVAILABLE_TOOLS` but is core (lives in `src/components/Search`, not a plugin directory).
- **State management**: no Redux/Zustand/global Context — state is local-per-plugin via the Model/Observer pattern; cross-cutting messages go through a shared `globalObserver` created in `App.jsx`.
- **Testing**: no test framework is configured or used in any of the three apps (no Jest/Vitest/Testing Library/Cypress configs, no `__tests__`/`.test`/`.spec` files found). Admin's `npm test` script is an unused Create React App default.
- Docs: `docs/rfcs/` contains RFCs (in Swedish, `rfc1.md`/`rfc2.md`) distinguishing "standard" plugins (2+ users) from "community" plugins.

## 4. Admin ↔ Client ↔ Backend Communication

**No direct communication between Admin and Client** — they are fully decoupled and interact only through the Backend's REST API and shared JSON files on disk. No iframe/postMessage/BroadcastChannel bridges exist between them.

**Backend REST API** (`apps/backend/server/apis/v2/router.js`), mounted at `/api/v2/`:
- `/config/:map` — GET, returns a map's config (read by Client; AD-filtered when AD is active)
- `/mapconfig` — GET/PUT/DELETE, full map CRUD (Admin-only writes, snapshotted to `App_Data/.backups/` on every write — fork feature)
- `/settings/*` — layer/tool settings (wmslayer, wmtslayer, arcgislayer, vectorlayer, xyzlayer, pmtileslayer, wfslayer, toolsettings), Admin-only writes
- `/informative/*` — document content used in "Informative"/DocumentHandler dialogs, Admin writes/Client reads
- `/ad` — Active Directory users/groups lookups
- `/fir` — real-estate (fastighetsinformation) report generation
- `/admin-auth` — login/logout for the fork's native admin password gate (see Auth, below)

**Outside `router.js`**, mounted directly as app-level middleware in `common/server.js`, each gated by its own `*_ACTIVE` env flag and each iterating `app.get("apiVersions")` so it mounts per active API version:
- `/wmsproxy/:layerId`, `/wmtsproxy/:layerId` — fork's authenticated WMS/WMTS tile proxies; per-layer Basic-auth credentials live in the layers store and are stripped from the client-facing config
- `/searchproxy/*` — backend relay for WFS search sources that don't answer CORS preflight, SSRF-whitelisted to already-configured söklager/WMS-sublayer search URLs
- `/detaljplanproxy`, `/detaljplanassetproxy` — Lantmäteriet NGP detaljplan söktjänst + document proxy, used by the PlanChecker plugin
- `/belagenhetsadressproxy` — Lantmäteriet Belägenhetsadress Direkt, used by the AddressSearch plugin
- `/markhojdproxy` — Lantmäteriet Markhöjd, used by the Coordinates tool
- `/fbproxy` — Sokigo FB proxy
- `/fmeproxy` — FME Server proxy

**Client**: `apps/client/public/appConfig.json` sets `mapserviceBase`. At startup (`apps/client/src/index.jsx`) the Client fetches `GET {mapserviceBase}/config/{mapName}`; if `mapserviceBase` is empty it falls back to loading static JSON from `/public` instead. A `diagnoseMapserviceBase()` helper in the same file detects and explains the common ways this setting is misconfigured (wrong origin, http/https mismatch, port mismatch).

**Admin**: `apps/admin/public/config.json` hardcodes backend URLs per module (layermanager, search, searchsources, mapsettings, informative, etc.). Admin uses jQuery `.ajax` calls (legacy) to hit the `/mapconfig` and `/settings` endpoints for CRUD.

**Shared state mechanism**: both apps ultimately read/write the same flat files in `apps/backend/App_Data/` — `{mapName}.json` per map and a central `layers.json` registry — via the backend's settings/config services, which read/write with `fs.promises`.

**Auth**: two independent gates can protect `/mapconfig`/`/settings`/etc., checked in `restrict.admin.js`:
1. **Native admin password gate** (fork-only, takes precedence): if `ADMIN_PASSWORD_HASH` is set and AD is off, every admin-only endpoint requires a valid signed session cookie obtained via `POST /api/v2/admin-auth/login` (6-hour expiry).
2. **Active Directory** (`activedirectory2`): when AD lookup is active, group membership gates writes; Client's read-only `/config` endpoint also filters map content by AD group membership when AD is active.
If neither is configured, every admin endpoint is open — the middleware logs a loud warning in that case.

## 5. Orphaned / Superfluous Code

Concrete findings, in descending size:

1. **Entire `apps/backend/server/apis/v1/` directory** (174 KB, 24 files: controllers/services/middlewares/utils) — orphaned. `apps/backend/server/common/server.js:26` hardcodes `const ALLOWED_API_VERSIONS = [2];`; `API_VERSIONS` in `.env` can only select a subset of that allow-list, never add to it, so v1 cannot be reached no matter how `.env` is configured.
2. **`scripts/legacy_unmaintained_build.sh`** — self-declares `"WARNING: This script is legacy and unmaintained. Use at your own risk."`, kept for reference only. The fork's actively-used build/deploy script is `scripts/installbuild_me.sh`.
3. **Commented-out IE11 polyfill imports** in `apps/admin/src/index.js` (`core-js`, `react-app-polyfill/ie11`, `react-app-polyfill/stable`) — dead, neither package is used anywhere else.
4. **Backbone.js + jQuery in `apps/admin/src/models/*`** — not dead code (actively used via `Model.extend()`), but a vestigial framework layer from an earlier admin architecture, consistent with AGENTS.md's note that Admin is legacy and shouldn't be majorly refactored.
5. **`react-smooth-dnd`** dependency — used in exactly one file (`apps/admin/src/views/components/FieldEditor.jsx`); a single-use dependency, not itself dead but a migration remnant.
6. `apps/admin/node_modules/form-data/README.md.bak` — a stray backup file inside a third-party package's extracted contents (harmless, not part of the repo's own code).
7. CHANGELOG.md references `buildConfig.json` as no longer used following the CRA→Vite migration for Client; the file itself has already been removed (confirmed absent), so no cleanup action is outstanding there — it's just a documented historical removal, not a currently-orphaned artifact.

Not orphaned, but worth flagging as a related gap: the client plugins **Fir**, **Kir** and **PropertyChecker** are all in `AVAILABLE_TOOLS` and actively loadable, but none of the three has an Admin editor (no entry in `apps/admin/src/views/tooloptions.jsx`'s `toolTypes`/`getActiveTool`) or an `admin-tool-*.md` guide — they're municipality-specific plugins that can only be configured by hand-editing a map's JSON. `admin-hidden-tools.md` already notes this for PropertyChecker; Fir and Kir have the same property but aren't mentioned anywhere.

No orphaned components were found in `apps/client/src` otherwise — the "legacy"-named `LegacyNonMarkdownRenderer.jsx` is actively wired into `Dialog.jsx` as an intentional fallback, not dead code.
