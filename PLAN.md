# Implementation Plan

This document describes how Wortweg is built: the order of work, the design decisions behind it, and the criteria each step must meet. Product requirements, scheduling rules and the data model are defined in [SPEC.md](SPEC.md).

## Progress

**Foundation**
- [x] [Step 1: CI/CD pipeline](#step-1-cicd-pipeline)
- [x] [Step 2: Data model and validation](#step-2-data-model-and-validation)

**Content**
- [x] [Step 3: Word collection](#step-3-word-collection)
- [x] [Step 4: Set catalogue and initial content](#step-4-set-catalogue-and-initial-content)

**Core logic**
- [x] [Step 5: Scheduler](#step-5-scheduler)
- [x] [Step 6: Session selection](#step-6-session-selection)
- [x] [Step 7: Persistence](#step-7-persistence)

**User interface**
- [x] [Step 8: Question card](#step-8-question-card)
- [x] [Step 9: Home screen and session flow](#step-9-home-screen-and-session-flow)
- [x] [Step 10: Route and settings screens](#step-10-route-and-settings-screens)

**Release**
- [x] [Step 11: Offline support](#step-11-offline-support)
- [x] [Step 12: Complete vocabulary](#step-12-complete-vocabulary)
- [x] [Step 13: Introduction, documentation and release](#step-13-introduction-documentation-and-release)

**Extensions**
- [x] [Step 14: Practice modes](#step-14-practice-modes)
- [x] [Step 15: Daily task and word lists](#step-15-daily-task-and-word-lists)
- [x] [Step 16: New app structure](#step-16-new-app-structure)
- [x] [Step 17: Reset progress](#step-17-reset-progress)

**More vocabulary**
- [x] [Step 18: A1 words](#step-18-a1-words)
- [x] [Step 19: B1 word collection](#step-19-b1-word-collection)
- [x] [Step 20: Levels in the route](#step-20-levels-in-the-route)
- [x] [Step 21: B1 content](#step-21-b1-content)

**Design follow-ups**
- [x] [Step 22: Bottom bar](#step-22-bottom-bar)
- [x] [Step 23: Reading words aloud](#step-23-reading-words-aloud)
- [ ] [Step 24: Placement test](#step-24-placement-test)
- [x] [Step 25: Reverse question](#step-25-reverse-question)
- [x] [Step 26: Studied days and weekly goal](#step-26-studied-days-and-weekly-goal)
- [ ] [Step 27: Milestones and finished sets](#step-27-milestones-and-finished-sets)
- [ ] [Step 28: Grouped settings](#step-28-grouped-settings)
- [ ] [Step 29: Optional Google sign-in](#step-29-optional-google-sign-in)
- [x] [Step 30: Card study mode](#step-30-card-study-mode)
- [x] [Step 31: Plural question](#step-31-plural-question)
- [ ] [Step 32: Verb conjugation](#step-32-verb-conjugation)
- [x] [Step 33: Dictionary search](#step-33-dictionary-search)
- [ ] [Step 34: Grammar topics](#step-34-grammar-topics)

Steps 1–18 and 22 are done. The open steps depend on each other as follows; steps that are not listed can be done at any time:

| Step | Needs |
| --- | --- |
| 21 | 19 and 20 |
| 24 | 21 |
| 28 | 20 and 24, because it groups their settings |
| 33 | 32, because verb results open its table |

Next after the Google sign-in release: verb conjugation with its tenses (Step 32), then the grammar topics (Step 34).

## Development workflow

Each step is a separate commit and goes through four stages:

1. **Plan:** review the step and the related sections of the specification.
2. **Code:** implement the change together with its tests.
3. **Test:** lint, type checking and the full test suite must pass.
4. **Review:** check the change against the specification and this plan.

Related steps share a branch and are merged together in one pull request:

| Branch | Steps |
| --- | --- |
| `data` | 2–4 |
| `logic` | 5–7 |
| `ui` | 8–10 |
| `release` | 11–13 |
| `practice` | 14 |
| `today-screen` | 15–16 |
| `reset-progress` | 17 |
| `bottom-bar-a1-words` | 18, 22 |

CI runs on every push. Changes reach `main` through a pull request with a passing CI run. Merging to `main` triggers a production deployment, so every merge must be releasable.

A merge into `main` is treated as a release. Changes, including small ones such as plan updates, are committed and pushed to a shared working branch without a pull request each; the pull request is opened when they add up to a release.

## Design decisions

### Review intervals

After a correct answer, the next review date uses the interval of the box in which the word was asked, not the box it moves to. A word answered correctly in box 1 moves to box 2 and is due again in 1 day.

A new word is asked with all its question types on its first day. Without mistakes it starts in box 3, is reviewed after 2, 4 and 7 days and is learned 13 days after its first answer; a word with a mistake on the way takes longer. New words are selected after the due reviews are completed, so that a day's session is complete in one go. The 14-day interval of box 5 applies only after a lapse.

### Answer feedback

Article colours overlap with the usual feedback colours: *die* is red and *das* is green. Correct and incorrect answers are therefore marked with an icon and a border instead of a colour.

### Finished sets

No set is locked: new words come in route order at the daily pace. Steps 4–10 describe an earlier rule that opened sets one by one; it was removed in step 15, because it slowed new words to about half of the daily goal. A set is shown as finished when all its words have reached box 3.

### Set progress

Words reach box 3 only without mistakes on their first day, or after correct answers on two days. Set progress therefore shows the words seen so far in a dimmer colour, next to the words known well. Step 16 shows the boxes by number on the home screen and in the word list, because the approved design teaches the Leitner system openly.

### More new words

The home screen holds the work of the day, says when it is done and shows the Leitner boxes. More new words are learned from a set page. They do not count towards the daily goal, and an unfinished batch does not reopen the day.

A day that starts with more than 30 overdue reviews brings no new words on its own. A session that runs past midnight keeps counting for the day it started, until 04:00, so that cards are not added to it.

### Practice modes

The daily session chooses the question type from the box of a word, so new users see only meaning questions at first. The practice modes let the user train one question type directly. Their answers are not stored, because extra correct answers would move words up without the waiting time that spaced repetition depends on. They use only words the user has already seen, so practice brings no new words.

### Exporting from an installed application

Downloads are unreliable in applications installed to the iOS home screen. An installed application therefore exports progress with the share sheet if the browser can share the file, and with a normal download otherwise.

### Updates

A new version is downloaded in the background and applied, with a reload, only while the home screen is shown. The application looks for a new version whenever it is opened or returns to the foreground, because an installed application can stay open for days.

### Security

The application works from its own files, so its content security policy allows only those, plus the Google hosts that the optional sign-in needs. This and the other security headers are set in `public/_headers`, and the build check fails if they are missing.

Only the deploy job and the preview cleanup use the Cloudflare token. Both install packages without their install scripts, and the deploy job publishes the files built by the CI job instead of building them again. GitHub Actions are pinned to commit hashes, because a version tag can be moved to different code.

### Visual design

The interface uses a single dark theme. The fonts (Inter and Space Grotesk) are bundled with the application, because fonts from an external server would not be available offline.

### Distractors

A distractor never shares its German form or any of its Turkish meanings with the correct answer or the other distractor. This guarantees that each meaning question has exactly one correct option.

### Vocabulary data

- Word IDs are stable after release, because learning progress is stored by ID. Homographs are distinguished by a suffix, such as `see-der` and `see-die`.
- Plural-only nouns, such as *Eltern*, use the article `die` and repeat the word in `plural`. A `null` plural is reserved for singular-only nouns.

### Sentence gaps

No ending may be attached to a gap, because it would show which option fits. A sentence also never starts with the gap unless the word is a noun, because all other words are written in lower case. Both rules are checked by the validation test.

### Content delivery

The first three sets are written before the application logic, so that development and testing use real vocabulary. The remaining sets are delivered in batches. This refines the content pipeline in the specification, which generates all content before development starts.

## Implementation steps

### Step 1: CI/CD pipeline

Establish automated quality checks and deployment before any feature work.

**Scope**
- Application scaffold with Vite, React, TypeScript, ESLint and Vitest
- Continuous integration with GitHub Actions on every push and pull request: install, lint, type check, test, build
- Public GitHub repository with a protected `main` branch
- Continuous deployment to Cloudflare Workers after CI passes: production from `main`, preview deployments for pull requests
- Cloudflare credentials stored as GitHub Actions secrets; no deployment for pull requests from forks

**Tests**
- Smoke test that renders the application

**Acceptance criteria**
- A pull request with a failing check cannot be merged.
- Each pull request from the repository receives a working preview URL.
- Merging to `main` updates the production site, and a failed CI run deploys nothing.

### Step 2: Data model and validation

Define the shared types and the rules that protect the vocabulary data.

**Scope**
- Types for words, sets, learning progress, settings and daily state
- `validateWords`, which reports every violation of the data validation rules in the specification

**Tests**
- A valid fixture passes
- One invalid fixture per rule produces the expected error

**Acceptance criteria**
- Every data validation rule in the specification is implemented and tested.

### Step 3: Word collection

Collect the A2 words with their articles, plurals and parts of speech. The working list and the tools for it stay on the local machine.

**Scope**
- A local working list in the ignored `source/` directory
- A report of the entries that still need a manual decision

**Acceptance criteria**
- The working list is complete, and a random sample has been checked.
- Nothing from `source/` is committed.

### Step 4: Set catalogue and initial content

Define the learning route and write the first three sets.

**Scope**
- About 60 themed sets of 15–25 words, ordered from the most everyday topics, with every collected word assigned to one set, recorded in `scripts/set-catalogue.json`
- `src/data/words.json` with about 60 words, including Turkish meanings, original example sentences and translations; it contains only sets whose content is complete

**Tests**
- `words.json` passes `validateWords` in CI
- Every set in `words.json` is complete and matches the catalogue, and catalogue IDs are unique

**Acceptance criteria**
- Meanings and sentences have been reviewed manually.
- Each sentence gap has only one sensible answer among its options.

### Step 5: Scheduler

Implement the Leitner rules as pure functions.

**Scope**
- Date helpers for local calendar days in `YYYY-MM-DD` format
- `questionType`, which selects the question type from the box and part of speech
- `schedule`, which returns the updated progress after an answer; the current date is passed as an argument

**Tests**
- Promotion and due date for every box
- Incorrect answers, including repeated ones: unchanged box and question type, due the next day, updated counters
- Recovery after a lapse, including in box 5
- Transition from box 5 to learned
- Question types for nouns and other words in every box
- Month and year boundaries, leap days and daylight saving changes

**Acceptance criteria**
- All scheduling cases in the specification's definition of done are covered.

### Step 6: Session selection

Determine which words are asked and which options are shown.

**Scope**
- `isSetUnlocked`: a set opens when at least 80% of the words in the previous set have reached box 3
- `pickSession`: due reviews, oldest first, followed by new words up to the daily limit; new words are selected once the reviews are completed
- `pickDistractors`: two words with the same part of speech from the same set, with a fallback to the full list

**Tests**
- Progress below, at and above the unlock threshold
- Review order, exclusion of learned words, and an empty session
- Daily limit, including a change during the day
- New words from a set unlocked by the same day's reviews
- Distractor fallback and uniqueness

**Acceptance criteria**
- Results are reproducible in tests: the date and the source of randomness are passed as arguments.

### Step 7: Persistence

Store progress, settings and daily state on the device.

**Scope**
- `src/storage.ts` as the only module that accesses `localStorage`, using the key `wortweg:v1` and a `version` field for future migrations
- Daily counter reset when the local date changes
- Request for persistent browser storage where supported
- Export of all stored data to JSON, and import that validates the data before it replaces anything

**Tests**
- Save and load, first launch, corrupted data, date change, and browsers without persistent storage support
- Exported data can be imported again without loss; invalid or incompatible files are rejected

**Acceptance criteria**
- Missing or corrupted data never prevents the application from starting, and unreadable data is kept under a separate key.
- A rejected import leaves the existing progress unchanged.

### Step 8: Question card

Build the component used for all three question types.

**Scope**
- Meaning, article and sentence questions with three options in random order
- Turkish meaning shown with article questions for homographs, such as *der See* and *die See*
- Answer feedback followed by the full card
- A shared component for article colours, with plurals in a neutral colour
- Mobile-first layout with a Turkish interface

**Tests**
- Prompt and options for each question type
- Feedback for correct and incorrect answers, and the content of the full card
- The article stays hidden until an article question is answered
- Only the first selected option is counted

**Acceptance criteria**
- Article colours are applied wherever an article is shown.

### Step 9: Home screen and session flow

Connect the scheduler, storage and question card into a complete session.

**Scope**
- Home screen with the number of due reviews and currently available new words
- New words from a set unlocked during the reviews are added to the same session
- Session with progress saved after every answer
- Summary with the number of correct answers and the words from the session that are due the next day
- Navigation between the screens without a router library
- Message when progress cannot be saved, such as when storage is full or blocked

**Tests**
- Complete session flow, from start to summary and saved progress
- Resuming an interrupted session
- Continuing with new words after the reviews unlock a set

**Acceptance criteria**
- Closing the application during a session does not lose any answers.

### Step 10: Route and settings screens

Show progress along the route and make the daily goal configurable.

**Scope**
- Route screen with finished, open and locked sets, and the progress of open sets
- Settings screen with 5, 10, 15 or 20 new words per day
- Export and import of progress as a JSON file in the settings, with a confirmation before existing progress is replaced

**Tests**
- Display of each set state and its progress
- A changed setting is saved and reflected on the home screen
- Import with confirmation, cancelled import and an error message for an invalid file

**Acceptance criteria**
- The route screen and session selection use the same unlock logic.
- Progress exported on one device can be imported on another, including from the installed application on iOS.

### Step 11: Offline support

Make the application installable and fully usable without a connection.

**Scope**
- Web app manifest and icons
- Service worker that precaches the application and vocabulary
- Updates that do not interrupt an active session

**Tests**
- CI check that the build contains the manifest and the service worker

**Acceptance criteria**
- After the first visit, the application reloads and completes a session without a network connection.

### Step 12: Complete vocabulary

Add the remaining sets in batches of about ten, with one commit per batch.

**Scope**
- Meanings, example sentences and translations for all remaining words

**Tests**
- `words.json` passes `validateWords` for every batch

**Acceptance criteria**
- Every word in the working list is included in a set.
- A sample of the content has been reviewed manually.

### Step 13: Introduction, documentation and release

Prepare the project for daily use and public presentation.

**Scope**
- Introduction on the first launch and a "Nasıl çalışır?" page in the settings
- README with a project overview, setup instructions, a description of the pipeline and a screenshot
- Final check against the definition of done in the specification

**Tests**
- The introduction is shown once and can be skipped; the help page opens from the settings and returns
- The full test suite passes on `main`
- Manual test on a phone: installation and a complete session in airplane mode

**Acceptance criteria**
- All release criteria in the definition of done are met, and the two-week daily use period can begin.

### Step 14: Practice modes

Let the user practise one question type at a time, separately from the daily session.

**Scope**
- Practice screen in the main menu with a mode for meaning, article and sentence questions
- `pickPracticeRound`: up to 10 random words that were asked before, only nouns for article questions
- Rounds with a summary of the wrong answers and a button for another round
- Modes without any words are disabled and explain why

**Tests**
- Word selection: words asked before, nouns only for articles, round size
- Each mode asks only its own question type
- A complete round, another round, and closing a round early
- Stored data is unchanged after a round

**Acceptance criteria**
- The daily session and its counters behave exactly as before.

### Step 15: Daily task and word lists

Make clear when the work of a day is done, and show the words that were learned so far.

**Scope**
- The home screen holds only the daily task and says when it is done, with the reviews due the next day
- More new words are taken on the practice screen; no new words on their own after a backlog
- A running session keeps its start day past midnight, until 04:00
- Word lists on the route screen, per set and for all seen words, grouped by how well each word is known
- The set lock is removed: new words arrive every day in route order, and every set can be opened

**Tests**
- Done state, extra words, backlog and midnight
- Opening a word list, its groups and the way back

**Acceptance criteria**
- An unfinished batch of extra words does not reopen the day.
- The word lists show no box numbers.

### Step 16: New app structure

Follow the approved design: daily task with Leitner boxes, one-tap practice, a word list and set pages.

**Scope**
- Tabs Bugün, Pratik, Kelimelerim and Rota; settings behind a header button
- The introduction of the first launch follows the new rules
- Leitner boxes on the Bugün tab
- Practice with mixed, single-type and hard-word rounds, and the result of the last round
- Word list with search, filters and days
- Set page to learn its new words and practise its seen words
- First day of a new word with all its question types; skipping a known word

**Tests**
- Scheduling of the first day and of a skipped word
- Practice selection, search, word stages
- The new screens and the session flow

**Acceptance criteria**
- Stored progress from earlier versions loads unchanged.
- Practice changes no progress.

### Step 17: Reset progress

Start over without clearing the browser data.

**Scope**
- A button in the settings that deletes progress and settings after a confirmation

**Tests**
- Confirming deletes the data and shows the introduction; cancelling changes nothing

**Acceptance criteria**
- Nothing is deleted without the confirmation.

### Step 18: A1 words

A1 and A2 are one level. The app already has most A1 words; add the missing ones to the matching sets.

**Scope**
- 43 content words with Turkish meanings, original sentences and translations
- A word goes to another fitting set when the first choice already has 25 words
- Pronouns, articles and possessives are left out, because a three-option card does not teach them

**Acceptance criteria**
- `words.json` passes validation, and ids and stored progress of existing words are unchanged.

### Step 19: B1 word collection

Collect the B1 words that the app does not have yet, with their articles, plurals and parts of speech. As in step 3, the working list and its tools stay on the local machine.

**Scope**
- A local working list in the ignored `source/` directory, without the words already in `words.json`
- A report of the entries that need a manual decision, such as a second meaning of an A1–A2 word

**Acceptance criteria**
- The working list is complete, and a random sample has been checked.
- Nothing from `source/` is committed.

### Step 20: Levels in the route

Let the app tell A1–A2 and B1 sets apart, before any B1 content exists.

**Scope**
- `level` on every set, checked by the data validation test
- The route has A1–A2 and B1 tabs and opens on the current level; a B1 set shows how many of its words come from A1–A2
- A B1 set page lists the words already seen in A1–A2 apart
- Each row of the word list has a level tag, without a level filter
- Bugün shows the current level and set, and a progress bar for each level
- A screen shows once when A1–A2 is finished; new words then come from B1
- Practice does not change
- The set catalogue lists the B1 sets after the A1–A2 sets (the sets themselves come with step 21)

**Tests**
- Validation of `level`, route tabs, the one-time screen, new words cross from the last A1–A2 set into the first B1 set

**Acceptance criteria**
- Ids and stored progress of A1–A2 words are unchanged.

### Step 21: B1 content

Write the B1 sets in batches, in route order. Every merged batch holds complete sets only, so the app can ship after each one.

**Scope**
- About 80 sets with Turkish meanings, original sentences and translations
- A size check of the offline cache after the first batch and at the end

**Acceptance criteria**
- `words.json` passes validation after every batch.
- A sample of each batch has been reviewed manually.

### Step 22: Bottom bar

The approved redesign of the four tabs. It does not depend on the B1 steps and can be done first.

**Scope**
- A calendar with a tick as the Bugün icon
- A thin line above the active tab and a bold label, so the state does not rely on colour
- A badge on Bugün with the cards left today, gone when the day is done; not red, which is the colour of *die*
- 24 px icons, 58 px touch targets, space for the home indicator

**Tests**
- The badge shows the open cards and disappears when none are left

**Acceptance criteria**
- The badge count matches the count on the Bugün screen.

### Step 23: Reading words aloud

A setting that pronounces the German word when its question opens.

**Removed:** the voice of the device was not good enough in use, so the setting and its code are gone. A stored `readAloud` value is ignored.

**Scope**
- The speech synthesis of the device, so that it works offline and adds no audio files; nothing is read where no German voice exists
- A switch in the settings, off at first, stored with the other settings and in the backup file
- A question must not give its answer away: the article and sentence questions speak only after the answer

**Tests**
- Speaks only when the setting is on, and not the answer of an open question

**Acceptance criteria**
- Stored data from earlier versions loads unchanged.

### Step 24: Placement test

Start where the user already is, instead of at the first set. It needs the B1 content of step 21.

**Scope**
- The last introduction page offers to start at A1–A2, take the test or start at B1; the test can be repeated from the settings
- 30 meaning questions, one per set from easy to hard, with a "Bilmiyorum" button
- The result starts new words at B1 if most A1–A2 answers are right, else at the first A1–A2 set with mistakes
- Only words answered correctly go to box 4; the others are not added in bulk, which would flood the reviews

**Tests**
- Choice of the test words and of the starting point

**Acceptance criteria**
- Progress of words that were not asked does not change.

### Step 25: Reverse question

The other direction of the meaning question: the Turkish meaning is shown, and the German word is chosen from three options.

**Scope**
- A fourth question type with the same three options and feedback as the others; German nouns are shown with their article
- Asked from box 3 on, mixed with the article and sentence questions; boxes 1 and 2 do not change
- From box 3 on, a wrongly answered question comes back with the same type
- Options have the same part of speech as the answer, from the same set where possible, with mixed articles
- Mixed practice includes it, without a tile of its own
- Distractors never share the meaning of the answer

**Tests**
- Options and distractors; the schedule stays correct for stored progress

**Acceptance criteria**
- Stored data from earlier versions loads unchanged.

### Step 26: Studied days and weekly goal

The first part of the "Yol" proposal: progress that is shown without points and without anything that can be lost.

**Scope**
- Store the days on which the user studied (an answer in a session or a finished practice round), also in the backup file
- A "Bu hafta" panel on Bugün with a goal of 5 days a week; a new week starts on Monday and a missed day resets nothing

**Tests**
- Counting the days of a week across month and year boundaries

**Acceptance criteria**
- Stored data from earlier versions loads unchanged.

### Step 27: Milestones and finished sets

**Scope**
- A "Yolun" panel on Bugün with milestones at 50, 100, 250, 500 and 1,000 learned words and at all words; reaching one shows a celebration once
- A short summary when all words of a set are well known or learned: the hardest words and the next set

**Tests**
- A milestone and a finished set are each announced only once

**Acceptance criteria**
- Words learned before this step count towards the milestones.

### Step 28: Grouped settings

**Scope**
- Groups for learning (level, new words per day, placement test), data (export, import, reset) and help (how it works)
- The level setting chooses where new words come from: with B1 they come from B1 at once, and A1–A2 reviews continue
- Article colours and the sentence translation get no setting

**Tests**
- The level setting changes which words are new

**Acceptance criteria**
- Stored data from earlier versions loads unchanged.

### Step 29: Optional Google sign-in

Keep progress across devices with Firebase, without requiring an account.

**Status:** live. The step is ticked once sign-in was tried in the app installed on an iPhone.

**Scope**
- Sign-in with Google is optional; without it the app works as it does today, and it keeps working offline in both cases
- The progress of a signed-in user syncs when the device is online; `localStorage` stays the copy the app reads
- A signed-in user can sign out and can delete the account together with the stored data
- A privacy text says what is stored and where, on a "Gizlilik" page under "Yardım"
- An "Hesap" group at the top of the settings shows sign-in and, when signed in, the sync state, sign-out and account deletion
- The content security policy allows only the hosts that sign-in and sync need
- When a device and the account both have progress at sign-in, the app asks which one to keep, showing the number of words and the last day studied of each; the two are not merged. If only one has progress, it is used without a question

**Tests**
- Choosing the device or the account when both have progress, no question when only one has, use without an account, account deletion
- Security rules: a user can read and write only their own data

**Acceptance criteria**
- A user who does not sign in sends no data anywhere.
- Sign-in works in the app installed on an iPhone, tested on a real device.

### Step 30: Card study mode

Look through words on cards, without questions.

**Scope**
- The front of a card shows the German word; turning it shows the meaning and the example sentence
- Swiping or buttons lead to the next and the previous card; "Tekrar göster" puts the card at the end of the deck
- Opens from Bugün (the new words of today), from a "Kartlar" section in Pratik (hard words, seen words, one set) and from the set page
- A setting chooses whether the front shows German or Turkish
- At the end, the words marked to be shown again are listed and can be looked through at once
- It changes no progress, and seeing a card does not count as asking the word

**Tests**
- A card to be shown again comes back at the end of the deck; progress and daily counters stay unchanged

**Acceptance criteria**
- Every action of a swipe can also be done with a button.
- Stored data from earlier versions loads unchanged.

### Step 31: Plural question

Ask for the plural of a noun.

**Scope**
- A question shows the noun with its article, such as "das Haus", with three options: the correct plural and two common mistakes
- The plural stays hidden until the answer
- Asked for nouns from box 3 on; not for nouns without a plural, plural-only nouns or nouns whose plural equals the singular
- A wrong answer brings the same type back the next day
- Pratik gets a "Çoğul" tile

**Tests**
- The two wrong forms differ from the correct plural and from each other; nouns without a usable plural never get the question

**Acceptance criteria**
- Stored data from earlier versions loads unchanged.

### Step 32: Verb conjugation

Practise and look up the forms of the verbs in the app.

**Scope**
- All forms of every verb ship with the app and work offline: regular verbs are generated by rule, irregular ones are entered by hand and reviewed
- Tenses: Präsens, Präteritum, Perfekt, Plusquamperfekt, Futur I, Futur II, plus Konjunktiv II and Imperativ
- Forms are practised for every subject (ich, du, er/sie/es, wir, ihr, sie/Sie), not only the third person; the table lists them all and a question names its subject in the sentence
- A question is a sentence with a gap, the infinitive below it and a tag naming the tense, with three options; separable verbs and compound tenses get two-part options ("rufe … an")
- It joins the sentence and reverse questions for verbs: Präsens from box 3, Perfekt and Präteritum from box 4, Plusquamperfekt and Futur from box 5; boxes 1 and 2 are unchanged
- A card shows a short line ("fahren · er fährt · fuhr · ist gefahren") that opens the table, with tense chips that scroll sideways
- The table is a sheet as in the approved design: the verb and its Turkish meaning on top, the tense chips below, one row per subject, forms with a changed stem in bold with a note that says what changes (a → ä), and a "Kapat" button
- Pratik gets a "Fiil çekimi" tile
- Kelimelerim gets two tabs, "Kelimeler" (the list as it is) and "Fiiller"
- "Fiiller" has a search box and the filters Gördüklerim, Düzensiz, Ayrılan and Hepsi (all A1–A2 verbs, unseen ones included); a row shows the infinitive, the short forms and the meaning
- The verb detail page shows the meaning and tags (düzensiz, Perfekt with sein), the three main forms, the tense chips with the table of the chosen tense, an example sentence, the word's box and set, and "Bu fiilin çekimini pratik et"

**Tests**
- Data validation: every verb has every form; the three options of a question differ

**Acceptance criteria**
- The table and the questions work offline.
- Stored data from earlier versions loads unchanged.

### Step 33: Dictionary search

Search all the words of the app, not only the seen ones.

**Scope**
- The search field of Kelimelerim looks through every word, by the German word or the Turkish meaning, also without umlauts ("hauser" finds "Häuser")
- Results are grouped into seen words, with their box, and words not seen yet
- A word opens its own page: article, plural, meaning, example sentence, its set and a button that opens the set
- A verb result shows its principal parts and opens the conjugation table (added with Step 32)
- A search without a match says the word is not in the app
- Looking a word up changes no progress and does not count as seen

**Tests**
- Matching with and without umlauts and by meaning; opening a word leaves the stored data unchanged

### Step 34: Grammar topics

Short grammar lessons with questions, next to the vocabulary.

**Scope**
- Pratik gets a "Gramer" section that shows the next topic
- The units screen has an A1 and an A2 tab; A1 is one list of 12 units with 33 topics, in order, with our own names and texts; nothing is locked and finished topics show the best score
- A topic is a short rule in Turkish, a table of the forms that change, three examples and 10 multiple-choice questions with a tag naming the topic
- A wrong answer shows the correct sentence and a one-line reason, and the question comes back at the end of the topic
- The end of a topic shows the score, the wrong answers with their reasons, the next topic and a button that asks the wrong ones again
- Grammar changes no Leitner boxes; scores are stored separately and are part of the backup

**Tests**
- Data validation: every topic has its rule, examples and 10 questions with one correct option
- A wrong answer comes back; scores survive export and import

**Acceptance criteria**
- Topics work offline.
- Stored data from earlier versions loads unchanged.

## Later

Ideas that are not scheduled and are not to be built yet.

- **Daily reminder:** a setting that reminds the user once a day. A web app cannot schedule a notification while it is closed; it needs web push sent by a server part, which the app does not have yet. On iOS it works only for the installed app.

## Out of scope

Features listed under "Out of scope" in the [specification](SPEC.md#out-of-scope) are not part of this plan and will be considered for a later version.
