# Wortweg

## Goal
A mobile-first, offline PWA for learning German A2 vocabulary (word, article, plural and meaning) through a route of themed sets and Leitner spaced repetition. CI/CD is set up before any feature work, and tests run on every push.

## MVP features
- [ ] **Three question types:** every card is a 3-option multiple choice question, and the app checks the answer:
  - *Meaning:* `das Haus` is shown, pick the Turkish meaning (ev / araba / okul).
  - *Article:* `Haus` is shown, pick der / die / das (nouns only).
  - *Sentence:* `Wir wohnen in einem großen ___.` is shown, pick the missing word.
  After each answer the full card is shown: article + word + plural, Turkish meaning, the sentence and its Turkish translation.
- [ ] **Practice modes:** besides the mixed daily session, each question type has its own practice mode that can be played at any time (see rules below).
- [ ] **Leitner spaced repetition:** five boxes; the box decides both the review interval and the question type (see rules below). A correct answer moves the word up a box. A wrong answer keeps the word on the **same question type** and brings it back **tomorrow**; once answered correctly it returns to the box it was in. Every wrong answer is counted per word and per question type.
- [ ] **Route of themed sets:** about 60 sets of ~20 words grouped by topic (Essen, Wohnen, Reisen, Arbeit...), ordered from the most everyday topics. New words come only from open sets; the next set opens when 80% of the current set's words reach box 3. A route screen shows every set and its progress. Default 10 new words a day, changeable in settings.
- [ ] **Article colours:** der = blue, die = red, das = green, everywhere an article is shown (word, answer buttons, card back). The plural is shown in a neutral colour, since it is always *die*.
- [ ] **Offline PWA with progress on the device:** installable to the home screen, works fully offline (all words ship with the app), progress and settings saved in `localStorage`, and the app asks the browser for persistent storage (`navigator.storage.persist()`) so iOS/Android do not wipe it. Progress can be exported to and imported from a JSON file in the settings, to keep a backup or move to another device.
- [ ] **Introduction and help:** on the first launch three short pages explain the daily new words, the growing intervals and how sets open; they can be skipped and are not shown again. The settings screen has a "Nasıl çalışır?" page on the same rules. The help page names the stages of a word (new, being learned, known well, learned). Neither shows box numbers.

## Out of scope
- Sync between devices, accounts, login (v2: progress stays on the device)
- "Hard words" set built from the wrong-answer counters (v2: the counters are collected from day 1 so the data is there)
- B1 vocabulary (v2, once A2 works in daily use)
- Typing answers, audio / pronunciation, speech recognition
- Streaks, points, badges, statistics charts
- Editing words inside the app (fix them in `words.json` and push)
- Docker (the app has no backend)
- Calling an AI API at runtime: all content is generated once and committed

## User flow
1. The user opens Wortweg on the phone (installed to the home screen). The home screen shows today's work: "12 reviews + 10 new words" and a Start button. Once that work is done it says so, with the number of reviews due the next day.
2. Due reviews come first, then new words from the open set(s).
3. For each card the user picks one of three options. The correct option gets a solid border and a check mark, a wrong choice a dashed border and a cross. Then the full card is shown with article colours. Then Next.
4. At the end a short summary: how many correct, how many come back tomorrow.
5. On the Route screen the user sees the sets as a path: finished, open (with the words seen so far, e.g. 14/20, and how many are at box 3+), locked. Tapping a finished or open set lists its words; a button lists all seen words. The words are grouped by the stage names of the help page (being learned, known well, learned, new), without box numbers.
6. On the Practice screen the user picks one question type and plays rounds of up to 10 questions, as often as they like. After the daily work they can also take more new words there.
7. In Settings the user can change the daily new word count (5 / 10 / 15 / 20) and export or import their progress.

## Spaced repetition rules

| Box | Next review after a correct answer | Question type (noun) | Question type (other words) |
| --- | --- | --- | --- |
| 1 | 1 day | meaning | meaning |
| 2 | 2 days | meaning | meaning |
| 3 | 4 days | article | sentence |
| 4 | 7 days | sentence | sentence |
| 5 | 14 days | sentence | sentence |

- A new word enters box 1 the first time it is asked.
- Correct in box 5 → the word is **learned** and is asked again only in practice.
- Wrong → `wrongCount` and `wrongByType[type]` go up, the box stays the same, `lapsed = true`, due tomorrow. Next correct answer while `lapsed` → box stays, `lapsed = false`, due after that box's interval. Next correct answer without a lapse → normal promotion.
- Dates are local calendar days, not 24-hour periods: "tomorrow" means any time tomorrow.
- A day's session: all due reviews (oldest due first), then up to N new words from open sets in set order.
- Backlog: if more than 30 reviews are overdue (due before today), the day brings no new words.
- Extra words: once the day's session is done, the Practice screen offers N more new words from open sets, as often as the user likes. They count like any new word, so they are reviewed the next day. They stay available after a backlog, because the user asks for them. An unfinished extra session does not reopen the day.
- A session that runs past midnight keeps counting for the day it started, until 04:00.
- Wrong options (distractors): two other words from the same set with the same part of speech; fall back to the whole list if the set has too few.

### Practice

- There are three modes: meaning, article (nouns only) and sentence. A mode asks only its own question type, whatever box a word is in.
- Practice uses words that were asked at least once in a daily session, including learned words. New words are introduced only by the daily session and by extra words.
- A round has 10 different words in random order, or fewer if fewer were asked so far.
- Practice never changes stored data: not the box, the due date, the wrong-answer counters or the daily counters.

All of these rules live in pure functions (`schedule`, `pickSession`, `pickPracticeRound`, `pickDistractors`, `isSetUnlocked`) so they can be unit tested without the UI.

## Data model

### `src/data/words.json` (committed, generated once, reviewed manually)
- **Word:** `id` (string, slug of the German word, unique), `de` (string, e.g. `Haus`), `article` (`der` | `die` | `das` | `null`), `plural` (string | `null`, e.g. `Häuser`; `null` for singular-only words), `pos` (`noun` | `verb` | `adj` | `other`), `tr` (string, Turkish meaning, short), `sentence` (string with exactly one `___` gap), `sentenceTr` (string, Turkish translation), `setId` (string).
- **Set:** `id`, `title` (German topic, e.g. `Essen und Trinken`), `titleTr`, `order` (number).

Content rules:
- Example sentences are **written by us**, never copied, A2 level, 4-10 words.
- The gap takes the word in its **dictionary form**, so options never give the answer away: nouns without the article (`Wir wohnen in einem großen ___.` → `Haus`), verbs in the infinitive (`Ich muss heute die Kinder ___.` → `abholen`).
- Reference material is never committed. Only the words themselves (headword, article, plural) go into the repo; the grouping into sets is our own.

### Progress in `localStorage` (key `wortweg:v1`)
- **WordProgress:** `box` (1-5), `dueDate` (`YYYY-MM-DD`), `lapsed` (boolean), `learned` (boolean), `wrongCount` (number), `wrongByType` (`{ meaning, article, sentence }`), `lastSeen` (`YYYY-MM-DD`).
- **Settings:** `newPerDay` (default 10).
- **Daily state:** `date`, `newIntroducedToday`, `newPaused` (optional, the day brings no new words because of a backlog).
- A `version` field allows migrations later.

### Data validation (runs in CI)
A Vitest test checks `words.json`: ids are unique, every noun has an article and every non-noun has `article: null`, every sentence has exactly one `___` with no letters attached to it, only nouns start a sentence with the gap, every `setId` exists, every set has 15-25 words, and every set has at least 3 words of each part of speech used in it (so distractors can be picked).

## Content pipeline (one-off, before the build starts)
1. The A2 words are collected locally, outside the repo: headword, article, plural, part of speech.
2. For each word, the Turkish meaning, a topic, an original example sentence with a gap and its Turkish translation are generated with AI assistance and written to `src/data/words.json`.
3. The validation test must pass. A sample of 2-3 sets is reviewed manually, and wrong meanings are corrected as they are found.

## Tech stack and rationale

### Option A: Vite + React + TypeScript, Cloudflare Workers (chosen)
- **Framework:** React + TypeScript on Vite. No router library: four screens (Home/Session, Practice, Route, Settings) switched by state.
- **PWA:** `vite-plugin-pwa` (Workbox service worker, precaches the app and `words.json`).
- **Storage:** `localStorage` behind a small `storage.ts` module (progress for ~1,000 words is well under 1 MB).
- **Tests:** Vitest for the scheduler and data validation; React Testing Library for one session flow test.
- **Quality:** ESLint + `tsc --noEmit`.
- **CI (set up first, step 1 of PLAN.md):** GitHub Actions on every push and pull request: install, lint, typecheck, test, build.
- **CD:** on merge to `main`, a GitHub Actions job deploys `dist/` as static assets to Cloudflare Workers with `wrangler deploy`; the Cloudflare API token lives in GitHub Actions secrets. Pull requests get a preview URL with `wrangler preview`.
- **Repo:** one public GitHub repo `busecoban/wortweg` with an MIT licence for the code.
- **Pros:** React has a mature ecosystem and strong testing support; Cloudflare Workers provides preview deployments for pull requests; static hosting is free and offline-friendly.
- **Cons:** React is heavier than needed for four screens; `localStorage` is lost if the browser data is cleared, so progress can be exported as a backup.

### Option B: Vite + React + TypeScript, GitHub Pages
- Same app, deployed with the official `actions/deploy-pages` workflow.
- **Pros:** everything in one place, no Cloudflare token needed.
- **Cons:** no per-PR preview URLs.

**Decision:** Option A. A pipeline with production deployments and PR previews allows every change to be checked in a real environment before it is merged. Cloudflare Workers is used instead of Cloudflare Pages because `pages.dev` addresses are not reachable from all networks, including those the app is used on.

## Engineering goals
- **CI/CD:** a GitHub Actions pipeline with lint, typecheck, test and build on every push, and automatic deploy with a secret on merge.
- **Testing:** unit tests for a real algorithm (Leitner scheduling with dates), a data validation test that guards generated content, one UI flow test.
- **PWA:** service worker, offline caching, installability, persistent storage.
- **Spaced repetition:** designing and testing the scheduling rules.

## Agent setup
Development uses Claude Code with two subagents, defined in `.claude/agents/`: `test-runner` runs the checks and `reviewer` reviews each change.

## Definition of done
- `main` is protected: a pull request cannot be merged unless CI (lint, typecheck, test, build) is green.
- Merging to `main` deploys to `wortweg.busecoban.workers.dev` automatically; pull requests get a preview URL.
- All collected A2 words are in `words.json` in themed sets, and the data validation test passes.
- Scheduler tests cover: correct answer promotion, wrong answer (same type, tomorrow, counters), return after a lapse, box 5 → learned, noun vs. non-noun question types, set unlock at 80%, daily new word limit.
- On a phone, the app installs to the home screen and a full session works in airplane mode.
- Article colours appear everywhere an article is shown.
- README explains what it is, how to run it, how the pipeline works, with a screenshot.
- The app has been used daily for two weeks.
