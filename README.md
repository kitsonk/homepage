# homepage

My homepage on the internet — [kitsonkelly.com](https://kitsonkelly.com). A server-rendered blog, CV and projects page
built with [Astro](https://astro.build/) 7 in SSR mode on Node 26 + pnpm, targeted at
[Cloudflare Workers](https://workers.cloudflare.com/) via `@astrojs/cloudflare`. Posts are Markdown, charts are
rendered server-side as SVG, and there is no first-party client-side JavaScript — the only script is GoatCounter's
`count.js` analytics embed.

## Requirements

- Node 26 (the toolchain relies on native TypeScript execution for `utils/*.ts` and `cli/*.ts`) and [pnpm](https://pnpm.io/) 12.
- No `.env` is needed for local work.

## Commands

| Command       | What it does                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `pnpm dev`    | Development server with hot reload on <http://localhost:4321> (binds `[::1]` only; stop with `pnpm exec astro dev stop`) |
| `pnpm cli`    | Content CLI: `pnpm cli post new` scaffolds a post (`pnpm cli post new --help` lists flags)                               |
| `pnpm check`  | Type-check (`astro check`) plus Biome formatting, linting and import sorting                                             |
| `pnpm format` | Apply Biome formatting, safe lint fixes and import sorting                                                               |
| `pnpm build`  | Production build into `dist/` (worker + statics)                                                                         |
| `pnpm start`  | Serve the build on <http://localhost:8787> via `wrangler dev` (requires a prior `pnpm build`)                            |
| `pnpm test`   | Unit tests (Vitest)                                                                                                      |

## Writing a post

A post is either a single Markdown file (`posts/my-post.md`) or a directory with an `index.md`
(`posts/my-post/index.md`) when it needs its own assets. The URL is always `/posts/<id>`, where `<id>` is the file or
directory name.

Scaffold a directory post with `pnpm cli post new`. It uses flags for any fields you supply and prompts for the rest
when stdin is a TTY; in non-interactive shells pass `--title` (and `--hero-alt` with `--hero`) or it exits with an
error. `--hero` copies the image into the post directory as `hero.<ext>`. Run `pnpm cli post new --help` for all flags.

```md
---
title: "HTTP Speed"
description: >
  Checking out how fast different runtimes are with the oak framework.
date: 2024-03-11T12:00:00+10:00
hero: ./hero.webp
summary: >
  Since I was writing recently about getting oak to work under Deno, Deno Deploy, Node.js, Bun
  and Cloudflare Workers, I started to wonder if there would be performance differences.
tags:
  - deno
  - deno deploy
author: kitsonk
---

Post body in Markdown. A directory post's assets are referenced by relative path, for example
`![Hero](./hero.webp)`.
```

- `title`, `date` and `author` are required; `author` must be a key in `config.json` (currently only `kitsonk`).
- `summary` is what cards and the RSS feed show; it falls back to `description`.
- `tags` is optional (defaults to an empty list) and becomes the RSS `<category>` entries.

Posts are loaded at build time by Astro's content collection (`src/content.config.ts`, validated with Zod); there is
no committed index to regenerate. `pnpm dev` picks up new or edited posts automatically; `pnpm build` prerenders the
static routes and post pages into `dist/client`.

## Project structure

```
src/pages/        routes: .astro pages and .ts endpoints (charts, RSS)
src/components/   presentational components (PostCard, PostArticle, Project, Role, …)
src/layouts/      App.astro — the HTML shell and all <head> metadata
src/lib/          shared types and helpers (meta, RSS builder, markdown response, author avatars)
src/styles/       global.css — the Tailwind entry point
posts/            Markdown source of truth, plus per-post assets
public/           static assets served at / (images, favicon, RSS logo, _headers)
utils/            content/domain logic: posts, read-time estimate, markdown plugins, chart SSR
cli/              dev-only content CLI (pnpm cli post new); not part of the Worker
astro.config.ts   Astro/Cloudflare adapter and Vite configuration
```

`AGENTS.md` documents the conventions, patterns and traps in more depth (aimed at AI assistants).

## Deployment

Cloudflare Workers: build with `pnpm build`; the adapter emits `dist/server/wrangler.json` (worker entry plus the
static assets in `dist/client`, including post assets and the `_headers` caching rules). Analytics counting is
client-side (the standard GoatCounter `count.js` embed in `src/layouts/App.astro`) and needs no configuration.

## Notes

- The chart SVGs (`/charts/rps-local`, `/charts/latency-edge`, …) and the RSS feed (`/rss-feed`) are rendered on demand
  from the data and content committed in the repository.
