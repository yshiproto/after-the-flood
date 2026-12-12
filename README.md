# After the Flood

After the Flood is a short, single-player strategy game that runs in the browser. A flood has damaged the water systems of a fictional coastal town. You coordinate the response for eight weeks and work with residents of three districts: Harbor, Market, and Ridge. Each week you spend two action points and a limited budget on water repairs, sanitation, treatment points, emergency water deliveries, oral rehydration supplies, and co-design with residents. A run takes about 10 to 15 minutes.

The districts start the flood with different water lines, sanitation, and clinics. The game asks you to balance immediate relief against permanent repairs and to close the gap between districts, not only to raise the town average. It was made for ANTH265 as an educational game. Its framing draws on Farmer (2004) on structural violence, Nations and Monte (1996) on respectful community participation, and WHO (2026a, 2026b) on cholera prevention, care, and community engagement.

> This fictional game simplifies cholera prevention and care for educational purposes. Its numbers and rules are not real-world predictions, medical advice, or a representation of any specific community.

The same disclaimer appears in the tutorial and on the in-game Sources screen. The game is an educational simplification, not an epidemiological simulator or a medical decision tool.

## Run it locally

You need Node.js 22.12 or later.

```sh
npm install
npm run dev
```

`npm run dev` serves the game at `http://localhost:5173/`.

```sh
npm run test
npm run build
```

`npm run test` runs the Vitest unit tests. `npm run build` type-checks and writes the static site to `dist/`. The build expects to be served from `/after-the-flood/`, the GitHub Pages path. To check it locally, run `npm run preview` and open `http://localhost:4173/after-the-flood/`.

Other scripts:

- `npm run lint` runs ESLint.
- `npm run typecheck` runs the TypeScript compiler without emitting files.
- `npm run replay -- routes/reference.json` plays a saved command route through the rules and prints each week.
- `npm run demo` records the captioned demo video to `media/demo.mp4`. It needs Google Chrome and `ffmpeg` on your `PATH`.

## End-to-end tests

The Playwright tests live in `tests/e2e/`. Install the browsers once, then run the tests:

```sh
npx playwright install chromium firefox webkit
npm run e2e
```

Locally, the `chromium` project uses your installed Google Chrome, and Playwright starts the dev server on port 5179. Each test, including its hooks and browser setup, has a global timeout of 60 s, set in `playwright.config.ts`. To run one project, add `-- --project=chromium`. To run on another port, for example when a second checkout is already running the tests, set `PW_PORT`:

```sh
PW_PORT=5180 npm run e2e
```

To test the production build, start the preview server, then point Playwright at it with `PLAYWRIGHT_BASE_URL`. Playwright then skips its own server.

```sh
npm run build
npm run preview
PLAYWRIGHT_BASE_URL=http://localhost:4173/after-the-flood/ npx playwright test
```

## Deploy

The workflow in `.github/workflows/deploy.yml` runs on every pull request and on every push to `main`. It runs lint, type-check, unit tests, and the build, then runs the chromium end-to-end tests against the production build under `/after-the-flood/`. In GitHub Actions, the `chromium` project uses Playwright's bundled Chromium.

A push to `main` also uploads `dist/` and deploys it to GitHub Pages with the official Pages actions. Pull requests never deploy. A merge to `main` is a deploy.

The deploy job needs GitHub Pages turned on with GitHub Actions as its source. A repository admin turns it on once in **Settings > Pages**, or with:

```sh
gh api -X POST repos/yshiproto/after-the-flood/pages -f build_type=workflow
```

The site is then served at `https://yshiproto.github.io/after-the-flood/`.

## Features

Implemented:

- An eight-week campaign with two action points per week, credits, and supply kits.
- Three districts with unequal starting water, sanitation, and care, on a 16 by 12 isometric map drawn in code.
- Six actions: water repair, sanitation, treatment point, emergency water delivery, oral rehydration supplies, and co-design with residents.
- A deterministic fictional case model that keeps prevention (water and sanitation) apart from care (treatment and rehydration), with a "How the model works" explainer.
- A weekly report with a district comparison, and three ending tiers judged on five targets, including the water gap between districts.
- A four-step tutorial, story beats after Weeks 2, 4, and 6, reflection questions, and a Sources screen with the references, the disclaimer, acknowledgments, and the license.
- Undo within a week, an automatic save in `localStorage` with Continue campaign, and offline play after the first load.
- Keyboard play, visible focus rings, text alternatives for the map, reduced-motion support, and layouts from 1280 by 720 down to 1024 by 768.

Deferred (PRD P2, optional polish):

- Camera pan, zoom, and other animations, such as water sparkle and building highlights.
- Sound and a sound toggle. The game has no audio.
- An alternate scenario.
- Richer buildings and more decorative tile variety.

## License and assets

The source is under the MIT License. See [LICENSE](LICENSE).

Third-party assets: none. The map, icons, and markers are drawn in code for this game. The game uses no third-party images, fonts, or audio. Text uses the system font stack (`system-ui`, `-apple-system`, `Segoe UI`, `Roboto`, `sans-serif`).

Built with React, TypeScript, and Vite. These are development and runtime dependencies under their own licenses, not bundled assets.

## References

Farmer, Paul. 2004. "An Anthropology of Structural Violence." *Current Anthropology* 45 (3): 305–25. https://doi.org/10.1086/382250.

Nations, Marilyn K., and Cristina M. G. Monte. 1996. "'I'm Not Dog, No!': Cries of Resistance against Cholera Control Campaigns." *Social Science & Medicine* 43 (6): 1007–24. https://doi.org/10.1016/0277-9536(96)00083-4.

World Health Organization. 2026a. "Cholera." September 29, 2026. https://www.who.int/news-room/fact-sheets/detail/cholera.

World Health Organization. 2026b. *Risk Communication and Community Engagement Readiness and Response Toolkit: Cholera*. Geneva: World Health Organization. https://www.who.int/publications/i/item/9789240122062.
