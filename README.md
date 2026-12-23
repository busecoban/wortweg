# Wortweg

Wortweg ("word path") is a mobile-first web app for learning German vocabulary with spaced repetition. It installs to the home screen and works offline. The interface is in Turkish.

**Live:** https://wortweg.busecoban.workers.dev

<p>
  <img src="docs/home.png" width="240" alt="Daily task with the five Leitner boxes">
  <img src="docs/answer.png" width="240" alt="A meaning question after a wrong answer, with the full word card">
  <img src="docs/route.png" width="240" alt="Route with the sets and their progress">
</p>

## Features

- 2,886 words (A1–A2 and B1) in 135 themed sets, each with article, plural, Turkish meaning and an example sentence
- Six question types with three options each: meaning, article, gap sentence, Turkish to German, plural and verb forms
- Practice with one tap: mixed, by question type or hard words, independent of the daily reviews
- Five Leitner boxes: a word answered correctly is reviewed at growing intervals until it is learned
- Words that are already known can be skipped and are checked a week later
- New words arrive every day, set after set; any set can also be learned or practised on its own
- A searchable list of the words seen so far
- Articles are colour-coded: *der* blue, *die* red, *das* green
- Progress is stored on the device and can be exported and imported
- Optional Google sign-in keeps the progress in an account and syncs it between devices
- No account needed: without signing in, no data leaves the device
- No AI calls at runtime

The full rules are in [SPEC.md](SPEC.md), and the implementation steps and design decisions in [PLAN.md](PLAN.md).

## Design

Dark, focused theme: Space Grotesk for words and numbers, Inter for text, and colour reserved for the articles. Answers are marked with an icon and a solid or dashed border, never by colour alone, because red and green are article colours.

<p>
  <img src="docs/design/today.png" width="200" alt="Today: the day’s cards and the Leitner boxes">
  <img src="docs/design/meaning-wrong.png" width="200" alt="Meaning question after a wrong answer">
  <img src="docs/design/article-correct.png" width="200" alt="Article question after a correct answer">
  <img src="docs/design/sentence.png" width="200" alt="Gap sentence question">
  <img src="docs/design/summary.png" width="200" alt="Session summary with the words that come back tomorrow">
  <img src="docs/design/practice.png" width="200" alt="Practice: a mixed round or one topic">
  <img src="docs/design/practice-summary.png" width="200" alt="Practice round summary">
  <img src="docs/design/route.png" width="200" alt="Route of themed sets">
  <img src="docs/design/settings.png" width="200" alt="Settings: optional sign-in, daily new words, export and import">
  <img src="docs/design/how-it-works.png" width="200" alt="How it works page">
  <img src="docs/design/onboarding.png" width="200" alt="Second introduction page: the Leitner boxes and their intervals">
</p>

## Install on a phone

Open the live site, then choose **Add to Home Screen** (iOS: share menu in Safari; Android: browser menu). After the first visit the app works without a connection.

## Development

Requires Node 22 (see `.nvmrc`).

```bash
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run lint` | ESLint, warnings count as errors |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit, data validation and UI flow tests |
| `npm run test:rules` | Checks `firestore.rules` against the Firestore emulator (needs Java 21) |
| `npm run build` | Production build in `dist/` |
| `npm run check:build` | Checks that the build can be installed, works offline and has its security headers |

Built with Vite, React, TypeScript, `vite-plugin-pwa`, Vitest and Firebase (Auth and Firestore).

### Project layout

- `src/logic/`: pure functions for scheduling, session selection and questions
- `src/components/`: screens and question card
- `src/sync/`: optional Google sign-in and sync with Firebase. The project needs Google sign-in enabled, the site as an authorized domain and redirect URI (`/__/auth/handler`), and the rules in `firestore.rules` published
- `worker/`: serves the Firebase sign-in pages under the app's own address
- `rules/`: tests for `firestore.rules`
- `src/data/words.json`: the vocabulary, validated by a test
- `scripts/`: set catalogue and build check

## Pipeline

The workflow in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request:

1. **CI:** install, lint, typecheck, test, build and build check.
2. **Rules:** tests the database security rules against the Firestore emulator. Publishing changed rules to Firebase is a manual step.
3. **Deploy:** publishes the build from CI, and runs only when both pass. A pull request gets its own preview URL, which [`preview-cleanup.yml`](.github/workflows/preview-cleanup.yml) deletes when the pull request is closed; a merge to `main` publishes to production on Cloudflare Workers.

`main` is protected, so a pull request cannot be merged while CI or the rules tests fail. The Cloudflare API token is stored as a GitHub Actions secret.

## License

[MIT](LICENSE)
