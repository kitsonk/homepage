# Repository Guidelines

Personal homepage of Kitson P. Kelly (kitsonkelly.com): a server-rendered
blog/CV site built with **Astro 7 SSR on Node 26 + pnpm**, targeted at
**Cloudflare Workers** via `@astrojs/cloudflare`. Strictly Markdown +
front-matter. There is **no first-party client-side JavaScript** — no islands,
no hydration, no signals — the only script is GoatCounter's `count.js` analytics
embed, so every interactive concern is a plain hyperlink or form.

## Project Overview

- 8 HTML pages, 6 chart-SVG endpoints (ApexCharts SSR → static SVG), an RSS
  feed, plus GoatCounter hit counting via the client-side `count.js` embed in
  `src/layouts/App.astro`. Raster images (post bodies, heroes, avatar, project
  logos) live in `src/assets/images/` and are optimised at build time.
- Content is committed Markdown under `posts/`, loaded at build time onto
  Astro's native stack: a `glob()` content collection validates front-matter
  with a Zod schema, and Sätteri (Astro's Rust markdown processor) renders
  bodies. There is no committed content index and no `build:posts` step.
- `/`, `/blog`, every post page (`src/pages/posts/[id].astro`) and the six chart
  endpoints are prerendered at build time (`export const prerender = true`) and
  served as Workers assets, so Astro can optimise their images. The other pages
  (`/about`, `/contact`, `/resume-cv`, `404.astro`), the `.md` endpoints, RSS
  and `llms.txt` are rendered per-request; nothing is cached in memory.
- This repo migrated off Deno (Deno Deploy) in Nov 2026. Deno is gone from the
  toolchain; the only `Deno.` string left is site prose about Oak in
  `src/pages/index.astro`.

## Architecture & Data Flow

```
request → src/layouts/App.astro (emits <head>, incl. the GoatCounter `count.js` embed) → src/pages/*.astro
                                                     ↑ `<App meta={meta}>…</App>` wraps every page
endpoints: src/pages/**/*.ts export `const GET: APIRoute` and return a Response (no layout)
```

- **Layout owns the document.** `src/layouts/App.astro` is the only
  `<html>`/`<head>` producer; it imports `src/styles/global.css` and emits
  `<slot />` inside `<body>`. Head-tag order is deliberate (see Patterns). No
  other file emits head tags.
- **Meta contract.** Pages build `const meta: MetaProps = { … }`
  (`src/lib/meta.ts`) and pass it down. `NOT_FOUND_META` is the shared 404 meta.
- **Content pipeline.** `posts/<id>.md` or `posts/<id>/index.md` (+ sibling
  assets) → `src/content.config.ts` (`glob()` loader over `./posts`, Zod schema
  via `astro/zod`) → `getCollection("posts")` / `render(entry)` from
  `astro:content` → `toPost()` / `allPosts()` in `utils/posts.ts` (exported as
  `Post[]`, date-desc) → pages/components. `src/pages/rss-feed.ts` feeds
  `allPosts()` (dates as ISO strings) to `buildRss()` in `src/lib/rss.ts`.
- **Post bodies are rendered by Astro.** `src/pages/posts/[id].astro` calls
  `render(entry)` and passes the resulting `<Content />` component as a slot
  into `PostArticle.astro`, which renders `<slot />` inside its `.markdown`
  div. Workers has no filesystem — never reintroduce runtime file reads or
  build-time generated indexes.
- **Prerendered post pages.** `src/pages/posts/[id].astro` is prerendered:
  `getStaticPaths` emits each post's exact id plus its lowercase form. Unknown
  `/posts/<id>` URLs fall through to the Worker and render `src/pages/404.astro`
  (on-demand, status 404); the old `posts/[id]/[...path].ts` asset endpoint is
  gone (Workers has no filesystem).
- **Post URL casing.** A request for another casing (e.g. `/posts/HTTP-SPEED`)
  misses the Workers asset layer, so `src/middleware.ts` resolves the post via
  `findPostEntry` and serves the exact-case HTML through the `ASSETS` binding
  (`cloudflare:workers`). `pnpm dev` has no `ASSETS` binding and 404s
  off-manifest casings.
- **Markdown negotiation.** `Accept: text/markdown` in `src/middleware.ts`
  rewrites only on-demand pages (`/about`, `/contact`, `/resume-cv`) to their
  `.md` endpoints. Prerendered pages are served as static HTML before the Worker
  runs, so markdown there is reachable only via the `.md` endpoints
  (`<link rel="alternate">`, `llms.txt`).
- **No state layer, no DI.** Data is the content collection plus
  `config.json`; request-scoped values come from `Astro.props`,
  `Astro.params`, `Astro.response`, `url`, `request`.

## Key Directories

| Path                    | Purpose                                                                                                                                                                                                                                      |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/pages/`            | Routes. `.astro` = page, `.ts` = endpoint (`export const GET: APIRoute`). File path maps to URL; `output: "server"` means routes are on-demand unless marked `export const prerender = true`.                                                |
| `src/components/`       | Presentational `.astro` components (`PostCard`, `PostArticle`, `Recent`, `Project`, `Role`, `ContactCard`, `NotFound`, `Footer`).                                                                                                            |
| `src/layouts/App.astro` | Single HTML shell + all `<head>` meta.                                                                                                                                                                                                       |
| `src/content.config.ts` | Content collection: `glob()` loader (case-preserving `generateId`), Zod schema, `readEstimate` loader wrapper.                                                                                                                               |
| `src/lib/`              | Shared TypeScript-only modules: `meta.ts` (`MetaProps`), `rss.ts` (`buildRss`, `escapeXml`, `RssPost`), `avatars.ts` (author avatars by `author` key).                                                                                       |
| `src/styles/global.css` | Only stylesheet: Tailwind v4 entry (`@import "tailwindcss"`, `@theme` tokens, `.markdown` rules, `--astro-code-*` Shiki variables). Imported only by the layout.                                                                             |
| `utils/`                | Content/domain logic: `posts.ts` (`Post`, `toPost()`, `allPosts()`, `recentPosts()`), `readEstimate.ts` + its test, `markdown/` (Sätteri parity plugins), `charts/` (ApexCharts SSR bridge + shared chart options).                          |
| `cli/`                  | Dev-only content CLI (`pnpm cli`): `post new` scaffolds `posts/<slug>/index.md` (flags or interactive prompts). Never imported by `src/` or `utils/`.                                                                                        |
| `posts/`                | Markdown source of truth plus per-post assets.                                                                                                                                                                                               |
| `public/`               | Static assets served verbatim at `/` (`images/**`, `favicon.ico`, `logo.svg`, `rss-logo.png`, `_headers`).                                                                                                                                   |
| `dist/`                 | Build output (gitignored): `dist/server/` (worker entry `entry.mjs`, chunks, **generated** `wrangler.json`), `dist/client/` (statics: `public/` copies, `_astro/*.css` and optimised images, prerendered `.html` pages and chart snapshots). |

## Development Commands

Run everything from the repo root via `pnpm` (requires **Node 26** — native
TypeScript execution for `utils/*.ts`; a Node 26 toolchain lives at
`~/.hermes/tools/node-26.12.1-darwin-arm64` on Kitson's Mac if the shell default
is older):

| Task          | Command                                            | Notes                                                                                                                                                                                                  |
| ------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm dev`    | `astro dev`                                        | Dev server on **http://localhost:4321** (HMR). Binds `[::1]` only — `localhost` works, `127.0.0.1` does not. Daemonises when stdin is not a TTY; manage with `pnpm exec astro dev stop\|status\|logs`. |
| `pnpm build`  | `astro build`                                      | Writes deployable output into `dist/` (worker + statics).                                                                                                                                              |
| `pnpm check`  | `biome check --error-on-warnings . && astro check` | Type-checks `.ts`/`.astro` (`@astrojs/check` + TypeScript) and enforces Biome formatting, linting and import sorting (warnings fail too).                                                              |
| `pnpm format` | `biome check --write .`                            | Applies Biome formatting, safe lint fixes and import sorting.                                                                                                                                          |
| `pnpm cli`    | `node cli/index.ts`                                | Content CLI: `pnpm cli post new` scaffolds `posts/<slug>/index.md` (flags, or interactive prompts when stdin is a TTY).                                                                                |
| `pnpm start`  | `wrangler dev -c dist/server/wrangler.json`        | Serves the built site on **http://localhost:8787** through workerd (the real Workers runtime + `_headers` semantics). Needs a prior `pnpm build`; rebuild after changes.                               |
| `pnpm test`   | `vitest run`                                       | Vitest 4, co-located `*.test.ts`.                                                                                                                                                                      |

Dependencies: pnpm 12 (`pnpm-lock.yaml`, `pnpm-workspace.yaml` carries pnpm
policy: `allowBuilds` for esbuild/workerd, a scoped `minimumReleaseAgeExclude`
for just-published Cloudflare packages). Markdown deps are
`@astrojs/markdown-satteri` plus `satteri` directly (the plugin factories
`defineMdastPlugin` / `defineHastPlugin` are imported from `satteri`, which
`@astrojs/markdown-satteri` does not re-export). `.npmrc` still carries a
`@jsr` registry scope, but no JSR packages are currently consumed — the old
`@std/front-matter` / `@deno/gfm` / `prismjs` deps are gone. Never hand-edit
`.npmrc`. `pnpm check` gates types (`astro check`) and formatting/linting
(`biome check`; config in `biome.json`; `public/` static assets excluded);
`pnpm format` applies Biome's fixes. VS Code settings use the Biome extension.

CLI dependencies are devDependencies used only by `cli/`: `@bomb.sh/router`
(routing, flags, help; Standard Schema), `@clack/prompts` (prompts), and
`valibot` (flag validation). Never import them from `src/` or `utils/`.

## Code Conventions & Common Patterns

**Astro components**

- Frontmatter declares `interface Props { … }` then
  `const { … } = Astro.props;`. Defaults live in that destructuring
  (`Role.astro`: `end = "Present"`).
- Children are slots, not props: `<slot />` (`Project`, `Role`, `ContactCard`,
  `App`, and `PostArticle`, which receives the post's `<Content />` component
  as its slot). New components take data as props (`{ post }`, `{ posts }`) rather
  than Markdown-through-children.
- Frontmatter is **straight-line code**: there is no early `return`, so
  everything derived from possibly-missing data must be guarded there.
  Prerendered routes like `src/pages/posts/[id].astro` throw when a path is
  missing and rely on `getStaticPaths` to supply every emitted id.
- Raw HTML only via `set:html` (`<Fragment set:html={icons[icon]} />`).
  Post bodies are no longer rendered via `set:html` — they are the
  `<Content />` component from `render(entry)`.
- Template expressions stay simple: flat ternaries
  `{cond ? (<>…</>) : (<>…</>)}` or `{cond ? … : null}`; `.map()` returning
  elements is fine. Hoist anything richer into frontmatter. Keep `{" "}` where
  it already exists.

**Imports and types**

- Relative paths inside `src/` (`../layouts/App.astro`, `./PostCard.astro`);
  `@/` for root crossings (`@/utils/posts.ts`, `@/config.json`); bare specifiers
  for dependencies (`astro`, `astro:content`, `astro/loaders`, `astro/zod`,
  `satteri`, `@astrojs/markdown-satteri`). Always include
  the `.ts`/`.astro` extension. The `@/` alias is configured in both
  `astro.config.ts` (Vite) and `tsconfig.json` (`paths`) — keep both in sync.
- Types shared with routes or tests live in `.ts`, never `.astro`:
  `MetaProps`, `NOT_FOUND_META`, `RssPost`, `Post`.
- The Zod schema library is `astro/zod`, not Valibot: Astro's
  content-collection validation hook is Zod-shaped end to end
  (`schema.safeParseAsync`, zod issue objects), and `astro/zod` re-exports
  Astro's own `zod` — no extra package. Don't swap in Valibot without a
  hand-rolled bridge.

**Naming**

- Components `PascalCase.astro`; routes `kebab-case` matching the URL
  (`resume-cv.astro`); endpoints `export const GET: APIRoute`; domain functions
  camelCase in `utils/`/`src/lib/`; tests `<module>.test.ts` co-located with the
  module.

**Error handling**

- Missing post → 404 status + `<NotFound />` (no throw). Unmatched URL →
  `src/pages/404.astro`.
- The GoatCounter `count.js` embed is async third-party code: if it fails to
  load or send (ad-blocked, offline), page delivery must be completely
  unaffected — never gate rendering on it.
- Never leak user text into the RSS XML — every node/attribute goes through
  `escapeXml`.

**Traps (do not "clean up")**

- `src/content.config.ts`'s `generateId` must stay case-preserving
  (`entry.replace(/\.md$/, "").replace(/\/index$/, "")`). The glob loader's
  default slugifies via github-slugger (lowercases), which would break URLs
  and RSS guids for mixed-case ids (e.g. `20-Year-High-School-Reunion`).
- `withReadEstimate` (same file) must delete-then-set: the scoped store's
  `set()` no-ops when the digest is unchanged, so a plain re-`set()` of the
  augmented entry silently never persists. `readEstimate` is schema-`optional`
  because the glob loader validates before the wrapper can augment (Zod strips
  unknown keys at `parseData`); `toPost()` closes the gap with its
  `entry.data.readEstimate ?? readEstimate(entry.body ?? "")` fallback — but
  that fallback runs under workerd's ICU at request time, where
  `Intl.Segmenter` splits URLs into words differently and five posts read
  +1 minute. The wrapper (Node, build time) is the source of truth; don't
  drop it.
- Analytics (GoatCounter) is client-side by design: the standard `count.js`
  embed in `src/layouts/App.astro` natively sends `p` (path), `t` (title),
  `r` (`document.referrer`) and `s` (`window.screen.width`); GoatCounter derives
  language from the hit's `Accept-Language`. Never reintroduce a server-side
  count fetch alongside it and never call `goatcounter.count()` manually — both
  double-count.
- Env plumbing differs per runtime: Vite blanks `process.env` in `astro dev`
  (read `import.meta.env`), and wrangler exposes no shell env to the worker.
  There are no env seams in the app — don't add one just to configure analytics.
- `_headers`: the adapter **prepends** its own `/_astro/*` immutable rule at
  build time — never hand-write that rule in `public/_headers`. `/posts/*` is
  `max-age=0, must-revalidate` deliberately: `_headers` cannot match query
  strings, so the old `?__frsh_c=` immutable behaviour is retired (see the
  migration handoff); ETag/304 come natively from the Workers asset layer.
  `/charts/*` maps `Content-Type: image/svg+xml; charset=utf-8` because Astro
  writes prerendered endpoint snapshots as extensionless files
  (`dist/client/charts/<name>`), which the Workers asset layer would otherwise
  serve without a useful `Content-Type`.
- Chart endpoints (`src/pages/charts/*.ts`) render through
  `utils/charts/ssr.ts`, the only module allowed to import `apexcharts`
  (`apexcharts/ssr` → `renderToHTML`). That helper keeps just the `<svg>`
  element and discards the hydration wrapper and its base64 config, so charts
  stay client-JavaScript-free. Never import `apexcharts` from an endpoint.
  These endpoints carry `export const prerender = true` (build-time snapshots),
  which is adapter-specific history: on `@deno/astro-adapter` 0.6.0 prerendered
  endpoint snapshots were served via `serveFile` with no `Content-Type`,
  breaking `<img>` embeds, so prerender was deferred; on `@astrojs/cloudflare`
  the same snapshots are Workers assets, and the `/charts/*` `_headers` rule
  restores the MIME — `export const prerender = true` is the sanctioned pattern
  for these endpoints.
- Two ApexCharts quirks the chart module works around: `BODY_TYPEFACE` must stay
  **single**-quoted, because `fontFamily` is interpolated unescaped into
  double-quoted SVG attributes (double quotes yield `font-family=""Mali"…"` and
  an unparseable SVG); and SSR serialises only the `<svg>` — the legend is HTML,
  so `legend` options never appear in the output.
- Markdown processor wiring in `astro.config.ts` is load-bearing:
  `markdown.processor` must be the explicit `satteri({...})` call — Astro's
  default Sätteri renderer only receives flat `syntaxHighlight`/`shikiConfig`/
  `gfm`/`smartypants`, not `mdastPlugins`/`hastPlugins`. `smartPunctuation:
  false` preserves straight quotes/dashes/ellipses. In `hastPlugins`,
  `satteriHeadingIdsPlugin()` must run before `headingAnchors()` (anchors need
  the injected heading id for their `href`); Astro also appends its own
  idempotent heading-ids plugin after user plugins.
- Raw HTML in post bodies is emitted **verbatim** (Sätteri re-emits it; there
  is no sanitizer — the old `@deno/gfm` sanitize-html step is gone). The
  Twitter embed `<script>` tags in 2 posts now load `widgets.js`; that is
  accepted. Don't reintroduce sanitization that strips them.
- Code theming uses Shiki `theme: "css-variables"`; override the
  `--astro-code-*` **variables** in `global.css`, never the `.astro-code`
  classes (inline styles win). `--astro-code-background` must be the box
  color (`--color-white` / `--color-gray-800` dark), not `transparent` — the
  `pre` inline style overrides `.markdown pre`'s background, and a
  transparent box with `.markdown code`'s background behind the text reads as
  highlighted text. `.markdown pre > code` stays `bg-transparent` for the same
  reason. `BODY_TYPEFACE` etc. are unrelated (charts).
- `App.astro` head order/defaults are intentional and mirrored from the previous
  site.
- `config.json` author lookup is unguarded in `PostArticle.astro` but guarded in
  `PostCard.astro` — a new `author` value must be added to `config.json`.
- Existing output quirks are deliberate parity (e.g. the stray `;` after
  `<strong>{title}</strong>` in `Role.astro`, `<html>` without `lang`,
  `.markdown` on both `<article>` and the inner `<div>`).
- Known renderer-serialization deltas vs the old `@deno/gfm` pipeline
  (accepted, not bugs): external links no longer carry
  `rel="noopener noreferrer"`, `<img>` serializes without ` /`, GFM tables
  use `style="text-align: …"` instead of `align="…"` (headers previously had
  alignment stripped by the old sanitizer).
- `pnpm check` is the type/formatter/linter gate: Biome (`biome.json`) plus
  `astro check` (`@astrojs/check` + TypeScript; `tsconfig.json` maps `@/*` to
  the repo root, and `src/env.d.ts` declares the `cloudflare:workers` module
  used by `src/middleware.ts`). Biome checks Markdown with
  `markdown.parser.frontmatter` on and `formatEmbeds` off (so post YAML and
  code blocks stay as written) and skips `public/`; `.astro` lint only sees
  frontmatter, so unused checks there are off (template references are
  invisible to Biome).
- Server processes fork: `pnpm start` (workerd) and `pnpm dev` (daemon) can
  outlive the parent shell. Kill the whole tree and confirm the port is free
  (`lsof -nP -iTCP:<port> -sTCP:LISTEN`) before re-verifying against a rebuilt
  `dist/`, otherwise you silently test a stale build.

## Important Files

| File                                      | Why it matters                                                                                                                                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `package.json` / `pnpm-workspace.yaml`    | Scripts, dependencies, pnpm 12 policy config.                                                                                                                                                          |
| `astro.config.ts`                         | SSR output, `@astrojs/cloudflare` adapter (`imageService: "compile"`, `session: false`), constrained image layout, `build.format: "file"`, Tailwind, `@/` alias, Sätteri `markdown:` processor wiring. |
| `wrangler.jsonc`                          | Source-level Wrangler config (name, compat date/flags). The **generated** `dist/server/wrangler.json` is what `pnpm start` uses.                                                                       |
| `src/layouts/App.astro`                   | Document shell and every head tag, plus the GoatCounter `count.js` embed.                                                                                                                              |
| `src/lib/meta.ts`                         | `MetaProps` / `NOT_FOUND_META` — change here first when meta changes.                                                                                                                                  |
| `src/content.config.ts`                   | `posts` collection: case-preserving `generateId`, Zod schema, `withReadEstimate` loader wrapper.                                                                                                       |
| `utils/posts.ts`                          | `Post`, `toPost()`, `allPosts()` (date-desc), `recentPosts()`.                                                                                                                                         |
| `utils/markdown/githubAlerts.ts`          | Sätteri mdast plugin: `> [!NOTE]` etc. → `div.markdown-alert` markup (golden HTML is the contract).                                                                                                    |
| `utils/markdown/headingAnchors.ts`        | Sätteri hast plugin: octicon hover-anchors on `h1`–`h6` with ids.                                                                                                                                      |
| `src/pages/posts/[id].astro`              | Prerendered post page (`getStaticPaths` emits exact + lowercase ids; `render(entry)` → `<Content />`).                                                                                                 |
| `src/middleware.ts`                       | Markdown negotiation for on-demand pages; case-insensitive post URL fallback through the `ASSETS` binding.                                                                                             |
| `src/pages/rss-feed.ts`, `src/lib/rss.ts` | RSS endpoint (via `allPosts()`) and escaped XML builder (`<generator>Astro</generator>`).                                                                                                              |
| `public/_headers`                         | `/posts/*` caching; `/charts/*` SVG MIME rules.                                                                                                                                                        |
| `utils/charts/ssr.ts`                     | ApexCharts SSR bridge (`renderToHTML` → bare `<svg>`); the only module that may import `apexcharts`.                                                                                                   |
| `config.json`                             | Author registry (`authors.kitsonk`).                                                                                                                                                                   |

## Runtime/Tooling Preferences

- **Node 26 + pnpm 12 only.** No Deno, no alternative package managers
  (npm/yarn/bun) — dependencies go in `package.json`. `node_modules/` is
  managed by pnpm (gitignored).
- **Vite is configured only inside `astro.config.ts`** (`vite:` key); there is
  no `vite.config.ts`. Do not call `astro`/`vite` binaries directly — go through
  `pnpm` scripts.
- `.env` is optional. There are no env seams — the app reads no environment
  configuration (analytics ships as the static `count.js` embed).
- Deployment: Cloudflare Workers. Build with `pnpm build`; the adapter generates
  `dist/server/wrangler.json` (worker entry + `assets.directory: ../client`,
  `nodejs_compat`, asset fallback). Deploy is handled by a separate
  staging/cutover workstream — do not bind kitsonk.com from this repo's tooling.
- **CLI (`cli/`):** dev-only, run with `pnpm cli` (`node cli/index.ts`).
  Node-native TypeScript — no enums, namespaces or parameter properties, and
  relative imports carry `.ts`. Flag validation uses valibot (Standard Schema);
  the content collection stays on `astro/zod`.
- Editor: any TS-aware editor against `tsconfig.json` (`astro/tsconfigs/strict`,
  `types: ["node", "vite/client"]`, `allowImportingTsExtensions`).

## Testing & QA

- **Framework:** Vitest 4. Co-located `<module>.test.ts`,
  `test("<fn> - <case>", () => {})`, `expect(...)` from `vitest`. No mocking, no
  table-driven cases in the repo yet — follow the existing single-test style.
- **Run:** `pnpm test`. Six test files today:
  `utils/readEstimate.test.ts`, `utils/charts/ssr.test.ts`,
  `utils/charts/options.test.ts`, `src/lib/rss.test.ts`,
  `src/lib/markdown.test.ts`, `cli/post.test.ts`.
- **Coverage today:** those unit tests, including `cli/post.ts` helpers and
  writer. `src/content.config.ts`, `utils/posts.ts`, `utils/markdown/**`, the
  CLI prompts/router integration, every endpoint and all `.astro` rendering are
  untested by automation.
- **Expectation:** keep the existing tests passing and add co-located unit tests
  for new pure logic in `utils/`/`src/lib/`. Behaviour of routes, endpoints,
  RSS, caching headers and markup is verified by smoke runs, not unit tests.
- **Required gates before yielding:** `pnpm install`, `pnpm check`,
  `pnpm build`, `pnpm test`, `git diff --check`.
- **Manual QA:** `curl` each route and assert on **content** (titles, counts,
  headings), not just status codes. Dev (`pnpm dev`, :4321, `[::1]` only) and
  production-shaped (`pnpm start`, :8787, workerd) differ: `_headers` caching
  rules, asset serving and 304s only exist under `pnpm start`; `astro dev`
  serves `public/` without the asset layer. Always kill the full server tree and
  `lsof`-confirm the port before rebuilding, or you will test a stale build.
