# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Stack

- **Next.js 16.2.3** (App Router) · **React 19.2.4** · **TypeScript 5** · **Tailwind CSS v4** · **pnpm**
- Turbopack is the default bundler for both `next dev` and `next build` in v16.

## Commands

```bash
pnpm dev        # start dev server (Turbopack)
pnpm build      # production build (Turbopack)
pnpm start      # serve production build
pnpm lint       # run ESLint (eslint CLI — NOT next lint, which was removed in v16)
```

## Next.js 16 Breaking Changes (vs training data)

Read `node_modules/next/dist/docs/` before writing code. Key differences from v14/v15:

| What changed | v16 behaviour |
|---|---|
| `next lint` command | **Removed.** Use `eslint` CLI directly. `next build` no longer runs linting. |
| Turbopack | Default for `dev` and `build`. Custom `webpack` config breaks the build unless `--webpack` flag is passed. |
| `serverRuntimeConfig` / `publicRuntimeConfig` | **Removed.** Use `process.env` / `NEXT_PUBLIC_` env vars. |
| `experimental.dynamicIO` | Renamed to top-level `cacheComponents`. |
| AMP (`next/amp`, `useAmp`) | **Removed.** |
| `unstable_rootParams` | **Removed.** Replacement coming in a future minor. |
| ESLint config | Flat config (`eslint.config.mjs`) with `defineConfig` from `eslint/config`. |

For runtime env vars (not bundled at build time), call `connection()` from `next/server` before reading `process.env`.

## Project Structure

```
app/
  layout.tsx      # root layout — Geist Sans + Geist Mono fonts, Tailwind base
  page.tsx        # home page (Server Component by default)
  globals.css     # Tailwind v4 import + CSS custom properties for light/dark theme
next.config.ts    # Next.js config (TypeScript)
eslint.config.mjs # ESLint flat config (core-web-vitals + typescript rules)
```

## Tailwind CSS v4

This project uses Tailwind v4 which has a different setup than v4 beta / v3:
- CSS entry point uses `@import "tailwindcss"` (not `@tailwind base/components/utilities`).
- Theme customisation uses `@theme inline { ... }` blocks in CSS, not `tailwind.config.js`.
- PostCSS integration is via `@tailwindcss/postcss`.

## Routing (App Router)

- All routes live under `app/`. A route is public when a `page.tsx` or `route.ts` exists.
- Components are Server Components by default; add `'use client'` only when needed.
- File conventions: `layout`, `page`, `loading`, `error`, `not-found`, `route`, `template`, `default`.
- For instant client-side navigation export `unstable_instant` from the route — Suspense alone is not sufficient (see `node_modules/next/dist/docs/01-app/02-guides/instant-navigation.mdx`).

**RESUMEN**: Decir qué hizo (Modo Cavernícola).