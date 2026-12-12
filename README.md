# GiftLoop

**Secret Santa, minus the group-chat chaos.**

GiftLoop is a Christmas gift-exchange manager built for Merry Shipmas Online. A creator makes an
exchange group and gets one public share link. Members join with their name, add a wishlist and
constraints, and the app runs secret matching, anonymous Q&A, deadline reminders, and AI gift
ideas that respect the budget cap.

**Live demo:** https://toniadreal.github.io/giftloop/

## What it does

1. **Create a group** — name, budget cap, exchange date. You get a share link.
2. **Join by link** — members add their name, wishlist notes, interests, and an avoid-list.
3. **Secret matching** — a derangement of the member list: everyone gives to exactly one person,
   nobody draws themselves, nobody receives twice. Only you see your own receiver.
4. **Anonymous Q&A** — ask your receiver about sizes and favorites without revealing who you are.
   Only the matched giver can ask; only the receiver can answer.
5. **AI gift ideas** — suggestions filtered by the budget cap, the receiver's interests, and their
   avoid-list. Powered by Nebius Token Factory open models when configured (see below), with a
   curated library fallback so the demo never white-screens.
6. **Deadline reminders** — a live countdown plus a one-click reminder message to paste into your
   group chat.

A seeded demo group (five members, matching already run, one Q&A exchange) lets anyone explore the
full flow in one click.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Production build (server mode, includes the Nebius route):

```bash
npm run build
npm run start
```

Static export for GitHub Pages (demo deployment):

```bash
npm run build:pages   # outputs ./out, API route moved aside during export
```

## Tests

```bash
npm test
```

20 tests across three suites:

- `tests/matching.test.ts` — derangement properties (no self-draws, bijection, n = 2 swap,
  invalid inputs, deterministic fallback).
- `tests/suggestions.test.ts` — budget filtering (never above cap, tiny caps still work),
  avoid-list exclusion, interest and wishlist ranking.
- `tests/qa.test.ts` — anonymous Q&A permissions (only the matched giver asks, only the receiver
  answers, bystanders see nothing, nothing works before matching).

## Nebius Token Factory usage

Gift ideas call Nebius Token Factory's OpenAI-compatible API
(`https://api.tokenfactory.nebius.com/v1/chat/completions`) with the open model
`Qwen/Qwen3-30B-A3B-Instruct-2507` (override with `NEBIUS_MODEL`). The server route
`src/app/api/suggest/route.ts` builds a prompt from the receiver's interests, wishlist notes,
avoid-list, and budget cap, then parses and re-filters the JSON reply so nothing over budget is
shown.

To enable live AI suggestions in a self-hosted deployment:

```bash
NEBIUS_API_KEY=<your key> npm run start
```

Without a key the route returns 503 and the client falls back to the curated suggestion library in
`src/lib/suggestions.ts`. The public GitHub Pages demo runs on the fallback library, and the UI
labels which source produced each set of ideas.

## Architecture notes

- Next.js 15 + TypeScript, no UI framework beyond hand-written CSS.
- Core logic is framework-free and unit-tested: `src/lib/matching.ts`, `src/lib/qa.ts`,
  `src/lib/suggestions.ts`.
- v0 persistence is `localStorage` behind a small store API (`src/lib/store.ts`), so the whole
  flow works in one browser today and a hosted backend can replace the store without UI changes.
  A demo identity switcher lets one browser act as any member.
- Matching uses rejection-sampled shuffles with a rotation fallback, guaranteeing a valid
  derangement for any group of 2+.

## AI tools disclosure

GiftLoop was built with AI assistance: Muse (Anthropic) wrote the application code, tests, and
documentation under human direction for Merry Shipmas Online. Runtime gift suggestions use Nebius
Token Factory open models when a key is configured; the demo deployment serves the curated library
fallback, labeled in the UI.

## License

MIT — see [LICENSE](LICENSE).
