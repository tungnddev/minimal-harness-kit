<!-- Generated from core/testing/playbooks/frontend.md; edit core/ or adapters/ and run npm run build:plugins. -->

# Frontend testing playbook

Default tool: Playwright Test.

## Applies when

The repository serves a browser UI: a single-page app, or server-rendered pages next to an API (Razor, templates).

## Ask

- Devices: desktop only (default), plus mobile web, plus tablet. Each extra device is one Playwright project (see Setup if missing).

## Start/stop

- The backend when it serves the pages. Otherwise the dev server at `APP_URL`, plus the backend when it is in this repository; the backend's start and stop lines apply to it.
- The dev server reaches the API through the project's switch (an env var, the proxy config). When that is hard-coded to the developer's backend port, the tests use that port, one backend at a time. Keep the dev server on its usual port: the API's allowed origins may list only that one.
- In a client repository, start only the dev server, pointed at the target.

## Design

- Few flows: one per screen journey, grouping acceptance criteria that share setup, about five checks at most per flow.
- Prepare the other state through the API; the action under test goes through the UI. An agreed UI submit stays a UI submit.
- Read the result back on screen.

## Run

- Files: `<tests>/web/<feature>.spec.ts`.
- From `<tests>/`: `EVIDENCE_DIR=<path to .evidence>/<run> npx playwright test web/<feature>.spec.ts`. A client repository adds `TARGET=<target>`.

## Evidence

- The test takes its own screenshots: one per checkpoint, named `<case>_<nn>-<step>.png`, and one of the screen when a case fails. Extra device projects add the device: `<case>_<nn>-<step>@mobile.png`.
- Playwright's own outputs stay where the config puts them (`test-results/`, `playwright-report/`) and are never linked from the report: traces and reports hold tokens.

## Tool notes

- Screenshots use `animations: 'disabled'`: modals, backdrops and toasts that fade are otherwise captured half-faded.
- Log in through the API and put the session where the app keeps it (local storage, a cookie) before opening the page, unless login is under test.
- `addInitScript` reruns on every navigation: a session seeded there overwrites a login made later through the page. When a case also logs in through the page, seed once per tab.
- A role whose login can't be scripted: the user saves a session once (`npx playwright codegen --save-storage=<tests>/.auth/<role>.json`), and specs load it with `storageState`.
- Another role's actions go through Playwright's `request` fixture, logged in as that role, with the helpers in `fixtures.ts`.
- A wrong state: change it through `request` after the page has loaded, then act. A double submit: `dblclick`, or the same `request` twice inside `Promise.all`.
- An export: take the file from the `download` event, or fetch the URL the API returns, and check its column titles and one known row. An xlsx file needs `exceljs` in the tests' dev dependencies: ask before adding it.
- Unique values in specs come from `Date.now()`.
- A payment form or captcha in the page: its test mode (test cards, test keys) or the development switch, never the live one; with neither, it is a manual check.
- A third-party request the test doesn't check (analytics, map tiles, a chat widget): the development switch, or stub it with `page.route`. Never stub the app's own API.
- Find a record the test created by its tag, with the page's search or filter, never by its row or page: leftover records move it.
- Never change `outputDir` or the reporter.

## Setup if missing

- In `<tests>/`, run `npm init playwright@latest` (TypeScript, tests in `web/`). It writes the standard config and its own `.gitignore` lines.
- Then add only: loading `.env` with `dotenv` (in a client repository, `.env.<target>` named by `TARGET`), `testDir: './web'`, `baseURL` from `APP_URL` when it is set, otherwise `BASE_URL`, `workers: 1` when tests share one database, the projects below, and, when the pages come from a dev server, a `webServer` with its command, `url: APP_URL`, `reuseExistingServer: false`, and the API's URL in `env` under the project's switch.
- One project per device the user chose. Extra devices run only tests tagged for them (`{ tag: '@mobile' }`):

  ```ts
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },        // 412×839, touch, Chromium
    // { name: 'iphone', use: { ...devices['iPhone 15'] }, grep: /@mobile/ },   // WebKit: npx playwright install webkit
    // { name: 'tablet', use: { ...devices['iPad Pro 11'] }, grep: /@tablet/ },
  ],
  ```
- An evidence helper, `<tests>/web/evidence.ts`, that every spec imports, so screenshots and proofs have one shape. Copy it unchanged: it holds no project values.

  ```ts
  import { test, type Page } from '@playwright/test';
  import fs from 'fs';
  import path from 'path';

  // The repository root: the nearest folder above this file that holds .git (a folder, or a file in a worktree).
  function repoRoot(): string {
    for (let dir = __dirname; path.dirname(dir) !== dir; dir = path.dirname(dir)) {
      if (fs.existsSync(path.join(dir, '.git'))) return dir;
    }
    return path.join(__dirname, '../..'); // no Git: assume <tests>/ sits at the root
  }

  // Call once per spec file, at the top level. Files go to EVIDENCE_DIR from the run command,
  // or to .evidence/<time>_<feature>/ for a manual run; each failing test leaves a numbered screenshot.
  export function evidence(feature: string, prefix: string) {
    const p = (n: number) => String(n).padStart(2, '0');
    const d = new Date();
    const time = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
    const dir = process.env.EVIDENCE_DIR ?? path.join(repoRoot(), '.evidence', `${time}_${feature}`);
    fs.mkdirSync(dir, { recursive: true });
    const device = () => (test.info().project.name === 'chromium' ? '' : `@${test.info().project.name}`);

    async function shot(page: Page, name: string, fullPage = false) {
      await page.screenshot({ path: path.join(dir, `${name}${device()}.png`), animations: 'disabled', fullPage });
    }
    function proof(name: string, data: unknown) {
      fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(data, null, 2));
    }
    test.afterEach(async ({ page }, info) => {
      if (info.status === info.expectedStatus) return;
      let name = `${prefix}_99-failure`;
      for (let i = 2; fs.existsSync(path.join(dir, `${name}${device()}.png`)); i++) name = `${prefix}_99-failure-${i}`;
      await shot(page, name);
    });
    return { shot, proof };
  }
  ```

- Shared helpers, `<tests>/web/fixtures.ts`: fixtures that log each role in through the API, check each identity's notes in `data.md` printing only status fields, and create and clean up each entity under test. Specs import them instead of writing requests; `data.md` names each helper and its endpoint.
- The smoke spec, `<tests>/web/smoke.spec.ts`: the fixtures log in and check the identities; the spec opens the main entity's page with the API session and finds its list, or the record a fixture created.
- When a Playwright config already exists, leave it unchanged: suggest the viewport in the review, point the skill at the project's screenshot pattern instead of adding `evidence.ts`, and point `data.md` at its fixtures, if any. Missing helpers and the smoke spec are still drafted.
