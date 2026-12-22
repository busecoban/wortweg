# Wortweg

Wortweg ("word path") is a mobile-first web app for learning German vocabulary with spaced repetition. It installs to the home screen and works offline. The interface is in Turkish.

**Live:** https://wortweg.busecoban.workers.dev

<p>
  <img src="docs/home.png" width="240" alt="Home screen with today's cards and the open set">
  <img src="docs/answer.png" width="240" alt="A meaning question after a wrong answer, with the full word card">
  <img src="docs/route.png" width="240" alt="Route screen with the sets and their progress">
</p>

## Features

- 1,384 words in 63 themed sets, each with article, plural, Turkish meaning and an example sentence
- Three question types with three options each: meaning, article and gap sentence
- A practice mode for each question type, independent of the daily reviews
- Five Leitner boxes: a word answered correctly is reviewed after 1, 2, 4 and 7 days and is then learned
- Sets open one after another, when 80% of the previous set is well known
- Articles are colour-coded: *der* blue, *die* red, *das* green
- Progress stays on the device and can be exported and imported
- No account, no backend and no AI calls at runtime

The full rules are in [SPEC.md](SPEC.md), and the implementation steps and design decisions in [PLAN.md](PLAN.md).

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
| `npm run build` | Production build in `dist/` |
| `npm run check:build` | Checks that the build can be installed, works offline and has its security headers |

Built with Vite, React, TypeScript, `vite-plugin-pwa` and Vitest.

### Project layout

- `src/logic/`: pure functions for scheduling, session selection and questions
- `src/components/`: screens and question card
- `src/data/words.json`: the vocabulary, validated by a test
- `scripts/`: set catalogue and build check

## Pipeline

The workflow in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request:

1. **CI:** install, lint, typecheck, test, build and build check.
2. **Deploy:** publishes the build from CI, and runs only when CI passes. A pull request gets its own preview URL, which [`preview-cleanup.yml`](.github/workflows/preview-cleanup.yml) deletes when the pull request is closed; a merge to `main` publishes to production on Cloudflare Workers.

`main` is protected, so a pull request cannot be merged while CI fails. The Cloudflare API token is stored as a GitHub Actions secret.

## License

[MIT](LICENSE)
