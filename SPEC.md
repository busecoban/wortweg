# Wortweg

## Goal
A mobile-first, offline PWA for learning German vocabulary (word, article, plural and meaning), first at A1–A2 and then at B1, through a route of themed sets and Leitner spaced repetition. CI/CD is set up before any feature work, and tests run on every push.

## MVP features
- [x] **Six question types:** every card is a 3-option multiple choice question, and the app checks the answer:
  - *Meaning:* `das Haus` is shown, pick the Turkish meaning (ev / araba / okul).
  - *Article:* `Haus` is shown, pick der / die / das (nouns only).
  - *Sentence:* `Wir wohnen in einem großen ___.` is shown, pick the missing word.
  - *Reverse:* the Turkish meaning is shown; choose the German word.
  - *Plural:* `das Haus` is shown, pick the plural (nouns from box 3 on whose plural differs from the singular).
  - *Verb form:* a gap sentence with its subject, infinitive and tense; pick the form. It shows no translation.
  After each answer the full card is shown: article + word + plural, Turkish meaning, the sentence and its Turkish translation.
- [x] **Practice modes:** besides the daily session, a mixed round, one mode for each question type and one for the hard words can be played at any time (see rules below).
- [x] **Leitner spaced repetition:** five boxes; the box decides both the review interval and the question type (see rules below). A correct answer moves the word up a box. A wrong answer keeps the word in its box and brings it back **tomorrow**; the next correct answer does not move it yet. A word the user already knows can be skipped. Every wrong answer is counted per word and per question type.
- [x] **Route of themed sets:** about 60 sets of ~20 words grouped by topic (Essen, Wohnen, Reisen, Arbeit...), ordered from the most everyday topics. New words come in route order, set after set; no set is locked. A route screen shows every set and its progress. Default 10 new words a day, changeable in settings.
- [x] **Article colours:** der = blue, die = red, das = green, everywhere an article is shown (word, answer buttons, card back). The plural is shown in a neutral colour, since it is always *die*.
- [x] **Offline PWA with progress on the device:** installable to the home screen, works fully offline (all words ship with the app), progress and settings saved in `localStorage`, and the app asks the browser for persistent storage (`navigator.storage.persist()`) so iOS/Android do not wipe it. Progress can be exported to and imported from a JSON file in the settings, to keep a backup or move to another device. The settings can also reset all progress after a confirmation, which starts the app as on the first launch.
- [x] **Word list:** all words asked so far, the last seen first, with a search and filters by stage and for the hard words.
- [x] **Introduction and help:** on the first launch three short pages explain the daily new words, the Leitner boxes with their intervals and the order in which the sets come; they can be skipped and are not shown again. The settings screen has a "Nasıl çalışır?" page on the rules, the boxes and the stages of a word (new, being learned, known well, learned).
- [x] **Optional Google sign-in:** keeps the progress in the user's account and syncs it between devices (see [PLAN.md](PLAN.md#step-29-optional-google-sign-in)). Without it, no data leaves the device.

## Out of scope
- Required accounts, and logins other than Google
- Typing answers, audio (no recordings, no reading aloud), speech recognition
- Points, rankings, achievement badges, streaks that can be lost, statistics charts (the box bars on the Bugün tab are the only chart). The weekly goal of 5 studied days resets nothing when a day is missed. Word milestones are planned, see [PLAN.md](PLAN.md#step-27-milestones-and-finished-sets)
- Editing words inside the app (fix them in `words.json` and push)
- Docker (the app has no server of its own)
- Calling an AI API at runtime: all content is generated once and committed

## More vocabulary (planned)
A1 and A2 are one level, called A1–A2. The A1 words that were missing are in the matching sets; pronouns, articles and possessives are left out.

B1 is the next level. It continues the route; it is not a separate mode.

- **Only new words:** the B1 list repeats most of A2. A word that is already in the app is not added again, so it keeps its id and its progress.
- **Route:** B1 sets come after the last A1–A2 set, on their own route tab. New words follow the route order, so the daily task reaches B1 when A1–A2 is finished. Every set is open, so a B1 set can be learned earlier from its page.
- **Sets:** each set gets a `level` (`A1–A2` or `B1`). Set size and validation rules stay the same.
- **Content:** Turkish meanings, sentences and grouping are our own, as for A2. Sentences for B1 words are at B1 level, 6-12 words.
- **Size:** 1,459 new words in 72 sets, on top of 1,427 A1–A2 words in 63 sets. Regional variants, feminine job titles with the same Turkish meaning and duplicates of known words are left out.
- **Placement test:** the user can take a short test, or choose B1, so that new words start there ([PLAN.md](PLAN.md#step-24-placement-test)). This is the exception to following the route from the first set.
- **Levels on screen:** the route has a picker for the level, the word list tags each word, and Bugün shows the progress of each level ([PLAN.md](PLAN.md#step-20-levels-in-the-route)).

Article colours and the Turkish translation of the example sentence stay always on; neither gets a setting.

## More ways to learn (planned)
- **Grammar topics:** short rules with questions, outside the Leitner boxes (see [PLAN.md](PLAN.md#step-34-grammar-topics)).
- **Verb conjugation:** tables and questions for the forms of the verbs (see [PLAN.md](PLAN.md#step-32-verb-conjugation)).
- **Dictionary search:** looking up any word of the app (see [PLAN.md](PLAN.md#step-33-dictionary-search)).
- **Plural question:** choosing the plural of a noun from three forms (see [PLAN.md](PLAN.md#step-31-plural-question)).
- **Card study mode:** looking through words on cards, without questions and without changing progress (see [PLAN.md](PLAN.md#step-30-card-study-mode)).
- **Milestones:** 50, 100, 250, 500, 1,000 and all words learned, each celebrated once, and a short summary when a set is finished.

## User flow
The app has four tabs: Bugün, Pratik, Kelimelerim and Rota. Each has a button for the settings in its header.

1. The user opens Wortweg on the phone (installed to the home screen). The Bugün tab shows today's work with a Start button, and below it the week's studied days towards the goal of 5 and the five Leitner boxes with their intervals and word counts. Once the work is done it says so, with the number of reviews due the next day.
2. Due reviews come first, then new words in route order, then the other question types of those new words.
3. For each card the user picks one of three options. The correct option gets a solid border and a check mark, a wrong choice a dashed border and a cross. Then the full card is shown with article colours. Then Next. A new word that was answered correctly can also be skipped as already known.
4. At the end a short summary: how many correct, the days of this week (after the daily task), how many come back tomorrow.
5. Pratik starts a round with one tap: mixed questions, one question type, or the hard words. It shows the result of the last round.
6. Kelimelerim lists the words asked so far, grouped by the day they were last seen, with a box number and the number of mistakes. Filters show the words being learned, the hard ones, the ones known well and the learned ones. "Hepsi" lists every word of the app from A to Z; it is the starting filter before the first word was seen. The search looks at every word of the app, by the German word, its plural or the meaning, with or without umlauts; the seen words come first. A word opens its page with plural, meaning, example sentence and set. Looking a word up changes no progress.
7. On the Rota tab the user sees the sets as a path: finished (all words at box 3+), started (with the words seen so far, e.g. 14/20) and not started. Tapping a set opens its page: learn its new words, practise its seen words, and see its words grouped by stage. The tab has two routes, Kelimeler and Gramer, with the level beside them. A set names how many verbs it has; its page lists them, offers one round with their forms (seen or not) and names the next grammar topic. Gramer lists the topics unit by unit with the best scores and marks the next one; a topic opened here leads back here.
8. In Settings the user can change the daily new word count (5 / 10 / 15 / 20), export, import or reset their progress and read the help page. While signed in, export and import are hidden and the settings button shows the first letter of the account.

## Spaced repetition rules

| Box | Next review after a correct answer | Question type (noun) | Question type (other words) |
| --- | --- | --- | --- |
| 1 | 1 day | meaning | meaning |
| 2 | 2 days | meaning | meaning |
| 3 | 4 days | article, plural or reverse | sentence or reverse |
| 4 | 7 days | sentence, plural or reverse | sentence or reverse |
| 5 | 14 days | sentence, plural or reverse | sentence or reverse |

- A new word enters box 1 the first time it is asked.
- A **reverse** question shows the Turkish meaning and asks for the German word, nouns with their article. From box 3 on, each review is a reverse question with a chance of one half (one third for a noun with a plural question, which then has the same chance); after a wrong answer the next review asks the same type again (`retryType`). Its options mix articles.
- **First day:** a new word that was answered correctly is asked again the same day with its other question types (nouns: article, then sentence; other words: sentence). If all are correct it moves to box 3, due in 2 days. A wrong one ends this and counts like any wrong answer. What is not answered by the end of the day is dropped.
- **Already known:** after a correct first answer the user can skip the word. It moves to box 4 and is checked after 7 days. The next card follows at once, without a page in between, and this can be undone there until that card is left with Next. If the check is wrong, the word goes back to box 1. This is the only case in which a word moves down.
- Correct in box 5 → the word is **learned** and is asked again only in practice.
- Wrong → `wrongCount` and `wrongByType[type]` go up, the box stays the same, `lapsed = true`, due tomorrow (the check of a skipped word is the exception, see below). Next correct answer while `lapsed` → box stays, `lapsed = false`, due after that box's interval. Next correct answer without a lapse → normal promotion.
- Dates are local calendar days, not 24-hour periods: "tomorrow" means any time tomorrow.
- A day's session: all due reviews (oldest due first), then up to N new words in route order, then the open first-day questions.
- Backlog: if more than 30 reviews are overdue (due before today), the day brings no new words.
- Words from a set: the set page offers all of its new words, at any time. They do not count towards the daily goal and their open questions do not reopen the day. They are reviewed like any other word.
- A session that runs past midnight keeps counting for the day it started, until 04:00.
- Wrong options (distractors): two other words from the same set with the same part of speech; fall back to the whole list if the set has too few.

### Practice

- Modes: mixed, meaning, article (nouns only), sentence, plural (nouns with a plural to ask for, in any box) and hard words. A set page starts a mixed round with the words of that set. Mixed and hard rounds choose a question type for each word.
- A hard word has at least one wrong answer and is not learned yet.
- Practice uses words that were asked at least once, including learned words.
- A round has 10 different words in random order, or fewer if fewer qualify.
- Practice never changes the progress of a word or the daily counters. Only the result of the last finished round is stored.

All of these rules live in pure functions (`schedule`, `pickSession`, `pickPracticeRound`, `pickDistractors`) so they can be unit tested without the UI.

### Level

- A setting chooses where new words come from: A1–A2 (default) or B1. The words of the other level follow once the chosen one has no unseen words left. Reviews of seen words continue.

### Placement test

- The last introduction page offers to start at A1–A2, take the test or start at B1. The settings repeat the test.
- 30 meaning questions, one word per set, from easy to hard (18 A1–A2, 12 B1), with "Bilmiyorum". No answer is shown.
- With at least 80% of the A1–A2 answers right, new words start at B1, else at the first A1–A2 set of the test with a mistake.
- Only new words answered correctly go to box 4 and are checked after a week. Other progress does not change. Closing the test changes nothing.

### Verb forms

- Every verb has all its forms offline: Präsens, Präteritum, Perfekt, Plusquamperfekt, Futur I and II, Konjunktiv II and Imperativ.
- A conjugation question is a gap sentence with its subject, the infinitive and the tense, with three options; two-part forms fill two gaps. From box 3 on, a verb review asks a form, the German word or the sentence with a chance of one third each. Box 3 asks Präsens, box 4 also Perfekt and Präteritum, box 5 also Plusquamperfekt and Futur.
- Pratik has a "Fiil çekimi" round (every tense but the imperative, which has no gap sentence).
- After an answer, a verb card shows its short line, which opens the table.
- Kelimelerim has a "Fiiller" tab with search and the filters Gördüklerim, Düzensiz, Ayrılan and Hepsi. A verb page shows tags, principal parts, the table and starts a round with that verb.

### Grammar

- A1 topics in units: a short rule in Turkish, a table, three examples and 10 multiple-choice questions.
- A wrong answer shows the correct sentence and a reason, and the question comes back at the end. The end shows the score of the first tries, the wrong answers, the next topic and a repeat of the wrong ones.
- Pratik shows the next topic without a score. Best scores are stored with the progress and are part of the backup. Grammar changes no word progress.

### Study cards

- Cards without questions. The front shows the German word, or the meaning if the setting says so; turning a card shows the word, its plural, the meaning and the example sentence.
- Buttons and swipes lead to the next and the previous card. "Tekrar göster" puts a card at the end of the deck; those cards are listed at the end and can be looked through again.
- Decks: the new words of today, hard words, all seen words, or one set (also its unseen words). Cards open from Bugün, Pratik and the set page.
- Looking at cards changes no progress, and a card does not count as asked.

## Data model

### `src/data/words.json` (committed, generated once, reviewed manually)
- **Word:** `id` (string, slug of the German word, unique), `de` (string, e.g. `Haus`), `article` (`der` | `die` | `das` | `null`), `plural` (string | `null`, e.g. `Häuser`; `null` for singular-only words), `pos` (`noun` | `verb` | `adj` | `other`), `tr` (string, Turkish meaning, short), `sentence` (string with exactly one `___` gap), `sentenceTr` (string, Turkish translation), `setId` (string).
- **Set:** `id`, `title` (German topic, e.g. `Essen und Trinken`), `titleTr`, `order` (number), `level` (`A1–A2` or `B1`), `earlier` (optional on B1 sets, ids of A1–A2 words that belong to the topic and are not taught again).

Content rules:
- Example sentences are **written by us**, never copied, A2 level, 4-10 words.
- The gap takes the word in its **dictionary form**, so options never give the answer away: nouns without the article (`Wir wohnen in einem großen ___.` → `Haus`), verbs in the infinitive (`Ich muss heute die Kinder ___.` → `abholen`).
- Reference material is never committed. Only the words themselves (headword, article, plural) go into the repo; the grouping into sets is our own.

### Progress in `localStorage` (key `wortweg:v1`)
- **WordProgress:** `box` (1-5), `dueDate` (`YYYY-MM-DD`), `lapsed` (boolean), `learned` (boolean), `wrongCount` (number), `wrongByType` (`{ meaning, article, sentence, reverse?, plural? }`), `lastSeen` (`YYYY-MM-DD`), `firstDay` (optional, the question types still open today), `skipCheck` (optional, the word was skipped), `retryType` (optional, the type of the last wrong answer from box 3 on).
- **Settings:** `newPerDay` (default 10), `levelDoneShown` (optional, the A1–A2 finished screen was closed).
- **Last practice:** `lastPractice` (optional): mode, set, date, correct and total.
- **Studied days:** `studiedDays` (optional): the days with an answer in a session or a finished practice round.
- **Daily state:** `date`, `newIntroducedToday`, `newPaused` (optional, the day brings no new words because of a backlog).
- A `version` field allows migrations later.
- **Account:** `wortweg:account` (only after "Google ile giriş yap"): user id and e-mail, the revision last seen and whether local changes wait for upload.

### Account data (only for a signed-in user)
One Firestore document per user, `users/{uid}`: `data` (the stored data above as text) and `revision` (grows with every write). `firestore.rules` lets a user read and write only their own document, with these two fields, at most 900,000 characters and a revision that grows by one. A write succeeds only if the revision is unchanged; when the device and the account both changed, the app asks which one to keep. A preview offers sign-in once its address is registered with Google. Sign-in pages are served under the app's own origin by `worker/index.ts`.

### Data validation (runs in CI)
A Vitest test checks `words.json`: ids are unique, every noun has an article and every non-noun has `article: null`, every sentence has exactly one `___` with no letters attached to it, only nouns start a sentence with the gap, every `setId` exists, every set has 15-25 words, and every set has at least 3 words of each part of speech used in it (so distractors can be picked).

## Content pipeline (one-off, before the build starts)
1. The words are collected locally, outside the repo: headword, article, plural, part of speech.
2. For each word, the Turkish meaning, a topic, an original example sentence with a gap and its Turkish translation are generated with AI assistance and written to `src/data/words.json`.
3. The validation test must pass. A sample of 2-3 sets is reviewed manually, and wrong meanings are corrected as they are found.

## Tech stack and rationale

### Option A: Vite + React + TypeScript, Cloudflare Workers (chosen)
- **Framework:** React + TypeScript on Vite. No router library: four tabs (Home, Practice, Words, Route), the settings and the sessions, switched by state.
- **PWA:** `vite-plugin-pwa` (Workbox service worker, precaches the app and `words.json`).
- **Storage:** `localStorage` behind a small `storage.ts` module (progress for all words is well under 1 MB).
- **Tests:** Vitest for the scheduler and data validation; React Testing Library for one session flow test.
- **Quality:** ESLint + `tsc --noEmit`.
- **CI (set up first, step 1 of PLAN.md):** GitHub Actions on every push and pull request: install, lint, typecheck, test, build.
- **CD:** on merge to `main`, a GitHub Actions job deploys `dist/` as static assets to Cloudflare Workers with `wrangler deploy`; the Cloudflare API token lives in GitHub Actions secrets. Pull requests get a preview URL with `wrangler preview`.
- **Repo:** one public GitHub repo `busecoban/wortweg` with an MIT licence for the code.
- **Pros:** React has a mature ecosystem and strong testing support; Cloudflare Workers provides preview deployments for pull requests; static hosting is free and offline-friendly.
- **Cons:** React is heavier than needed for a few screens; `localStorage` is lost if the browser data is cleared, so progress can be exported as a backup.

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
This covers the first release (steps 1–13 of [PLAN.md](PLAN.md)). The two weeks of daily use are the last open item.

- `main` is protected: a pull request cannot be merged unless CI (lint, typecheck, test, build) is green.
- Merging to `main` deploys to `wortweg.busecoban.workers.dev` automatically; pull requests get a preview URL.
- All collected A1–A2 words are in `words.json` in themed sets, and the data validation test passes.
- Scheduler tests cover: correct answer promotion, wrong answer (same type, tomorrow, counters), return after a lapse, box 5 → learned, noun vs. non-noun question types, new words in route order, daily new word limit.
- On a phone, the app installs to the home screen and a full session works in airplane mode.
- Article colours appear everywhere an article is shown.
- README explains what it is, how to run it, how the pipeline works, with a screenshot.
- The app has been used daily for two weeks.
