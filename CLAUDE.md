# CLAUDE.md

This file provides guidance to Claude Code when working with code in this repository.

## Overview

Endure is the frontend for a gamified training platform that prepares athletes for an A-priority trail running race. It is styled like a Dungeons & Dragons campaign: the athlete is a character, training earns XP in five ability scores, and the race is the final boss.

The full spec is `../docs/SPEC.md`. The API lives in `../endure-api` and documents its own rules in `../endure-api/CLAUDE.md`.

## Goal

Ship the platform in the six milestones of `../docs/SPEC.md` section 15. Each milestone ends with a product the athlete can use through this frontend and the API. Each milestone file in `../docs/milestones/` splits it into batches. Build one batch at a time, in order, and finish each batch with the check it names before starting the next.

## Stack

- Vite + React + TypeScript. `react-router` for routing.
- Fonts from `@fontsource`: Cinzel for headings, Alegreya Sans for body text.
- No CSS framework and no data-fetching library. Add one only when plain CSS or `fetch` falls short, and say why.

## Commands

```bash
npm install
npm run dev      # http://localhost:5173, needs the API on http://localhost:5170
npm run build    # type-checks, then builds
npm run lint     # oxlint
```

`VITE_API_URL` is set in `.env.development`. The app throws at startup when it is missing.

## Conventions

- Call the API only through `api()` in `src/api.ts`. It adds the base URL and the bearer token, and throws `ApiError` with the API's problem `detail` as its message.
- The access token lives in `localStorage` under `accessTokenStorageKey`.
- Theme colours and fonts are CSS custom properties in `src/index.css`. Use them instead of raw values.

## Visual style

The mood board is `../docs/ui-inspiration/`. Dark, near-black surfaces with an arcane purple glow, gold for titles, uppercase Cinzel headings with wide letter spacing, headings flanked by thin ornamental rules, and diamond-framed icons. Keep the interface readable first: the game styling decorates real training data and never hides it.

## Git

- Never commit directly to `main`. Work on one branch per milestone, named after its file, for example `m1-accounts-and-campaign`. Use the same branch name in `../endure-api`.
- Commit each batch once its check passes. Each commit must build.
- Never push or merge into `main`. The user pushes and merges. One exception: the orchestrator of a `../docs/prompts/run-multiple-milestones.md` run pushes each finished milestone branch, merges it into `main` and pushes `main`. Its batch agents never push or merge.
- Never force-push or rebase shared history.
