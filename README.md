# Re-entry

[Open the app](https://4onv.github.io/Re-entry/) · [Start a fresh example](https://4onv.github.io/Re-entry/?demo=1)

The example resets on reload and leaves saved student progress alone. Use the normal link to test resuming a lesson.

A student who missed four algebra lessons has fifteen minutes before tomorrow's class. Which skills should they practice first?

## Run it

Use Node.js 22.18 or newer. The build reads the local lesson data, checks the prerequisite map against the simulation, and bundles one self-contained HTML file. No package installation, account or API key is required.

```sh
node web/build.mjs
```

Open `dist/index.html` in a browser. For a public demo, serve just that file as `index.html` on a static host. On some Node versions the built-in TypeScript stripper prints an experimental warning.

## Try it in two minutes

1. Start from the example with 5–8 missed and 9 tomorrow. The 32 minutes of missed work include 14 minutes needed tonight. Switch to 10 and the estimate rises to 23. Switch back to 9.
2. Pick **Start quick check**. For 3x + 5 = −7, choose x = −4 but add 5 in your explanation. The right number alone keeps lesson 6 in the plan. Pass lesson 5 with x = −5 and subtract 9. Finish lesson 6 with x = 4.
3. Solve 7 − 3x = x − 5. Choose an invalid move to see feedback, then use either valid first move. Undo works. Reload between steps. Finish with x = 3, check by substitution, then plan for 10 using the waiting list. Lesson 7 comes back and 8 still waits.
4. Open **Teacher**. The sample class needs two-step equations. Edit Jo and set lesson 6 to **Missed · passed check**. Now only Sam needs a warm-up, and the tie goes to one-step equations. Reset the class to repeat.

## Try a ten-minute review

Set **Time for review** to 10 minutes in the example. Both skills stay in the plan even though the review runs four minutes over. After the missed reasoning and the successful lesson 5 check above, only eight minutes of review remain. The budget includes completed practice and excludes checks and tomorrow’s problem.

Open **My note for class** to print or save a local text file with the missed lessons, tricky question and progress. The student decides whether to share it. In the teacher view, **Project warm-up** hides the roster and answer. Reveal the solution, stop sharing the screen and exit to the roster.

## Check the implementation

```sh
node --test simulation/engine.test.mjs web/balance.test.mjs web/session.test.mjs
node simulation/run.mjs
```

See [the comparison and assumptions](simulation/README.md). The 255 scenarios are an exhaustive simulation for lesson 9. The estimated times exclude diagnostic questions. They cannot establish learning outcomes or actual time saved.

For optional browser tests with Playwright, build first. Install Playwright in a development environment and run the following from the repository root.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node web/journey.cjs
```

Pass a deployed URL as the last argument to test the same journey against a static host. The script uses isolated browser contexts. It exercises changes to the target lesson, failed and successful checks, practice, reload, two equation strategies, a fresh problem, deferred lessons, teacher edits and recovery from invalid saved data at three viewport sizes.

## Scope

- `content/unit.json` contains one 11-lesson linear equations unit. The current classroom UI assumes sequential lesson IDs in teaching order.
- `src/engine` provides the prerequisite traversal, diagnostic sequence and warm-up selection. A correct answer and reason can remove one branch of the plan. An earlier skill needed on a different branch stays.
- `web` contains this standalone integration. Lesson 9 adds guided algebra and two fresh variants. Other targets use the unit's practice questions. One successful problem is limited evidence of understanding.
- The browser saves the current student plan locally where storage is available. No student names, absence reasons or external services are needed. Teachers edit fictional records held in memory. These do not sync with the student view.
- The team supplied the project concept, map and lesson content. Codex helped implement the engine, simulation, browser interface and tests.
