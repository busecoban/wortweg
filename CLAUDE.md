# CLAUDE.md

This file gives Claude Code guidance for working in this repository.

## Project overview

Wortweg ("word path") is a mobile-first, offline PWA for learning German vocabulary (A1–A2 and B1): word, article, plural and meaning. Words come in a route of themed sets (~20 words each). Every card is a 3-option question of one of four types (meaning, article, sentence, reverse), scheduled with five Leitner boxes. Articles are colour-coded: der = blue, die = red, das = green. See SPEC.md for the full specification, including the spaced repetition rules.

PLAN.md lists the implementation steps. Its checklist shows which are done, and the table below it which open steps depend on others. Ask which open step comes next instead of taking the first one.

### Stack
- Vite + React + TypeScript; no router library (four tabs, settings and sessions switched by state)
- `vite-plugin-pwa` for the service worker, offline precache and installability
- Progress and settings in `localStorage` (key `wortweg:v1`) behind `src/storage.ts`; call `navigator.storage.persist()`
- Word data: `src/data/words.json`, generated once and committed
- Vitest for the scheduler and the data validation test; React Testing Library for one session flow test; ESLint + `tsc --noEmit`
- CI: GitHub Actions on every push and pull request (install, lint, typecheck, test, build)
- CD: on merge to `main`, deploy `dist/` as static assets to Cloudflare Workers with `wrangler deploy`; the API token lives in GitHub Actions secrets

### Key constraints
- Scheduling rules live in pure functions (`schedule`, `pickSession`, `pickPracticeRound`, `pickDistractors`) with unit tests. Dates are local calendar days (`YYYY-MM-DD`), never 24-hour periods.
- A wrong answer does not move a word down a box: same box, due tomorrow, `lapsed = true`, counters go up. The one exception is the check of a skipped word, which goes back to box 1.
- Article questions are for nouns only; other words go from meaning straight to sentence questions.
- Sentence gaps take the word in its dictionary form (noun without article, verb in the infinitive) so the options never give the answer away.
- Never commit anything from `source/` (local reference material and tools). Only the words themselves (headword, article, plural) go into the repo. Example sentences, Turkish meanings and the grouping into sets are our own.
- No AI API calls at runtime.
- App UI text is Turkish; German content stays German; code, file names and JSON keys are English.

### Commands
- `npm ci`: install the locked dependencies (Node 22, see `.nvmrc`)
- `npm run dev`: start the dev server
- `npm run lint`: ESLint, warnings count as errors
- `npm run typecheck`: `tsc --noEmit`
- `npm test`: run all tests once
- `npm run test:rules`: check `firestore.rules` against the Firestore emulator (needs Java 21)
- `npm run build`: production build to `dist/`
- `npm run check:build`: check that the build can be installed, works offline and has its security headers

CI (`.github/workflows/ci.yml`) runs lint, typecheck, test, build and the build check on every push and pull request. When they pass, the `deploy` job publishes to the Cloudflare Worker `wortweg` (`wrangler.jsonc`): production from `main`, a preview for each pull request. There is no local deploy command.

## Rules
- Read SPEC.md first.
- Every feature: plan → code → test-runner → reviewer.
- Code without tests is not done.
- Small changes: commit and push them to the shared working branch, without a pull request for each one.
- Ask me before any merge, deploy or delete. A merge into `main` is a release: collect changes on the branch and merge when they add up to one.
- When the UI changes, update the design file and the screenshots in `docs/` too.
- Use English for code, comments, commit messages, file names, agent names and technical terms.
- Explain things to me in Turkish, keeping technical terms in English.
