# After the Flood implementation plan

This program builds the game that `After_the_Flood_PRD.md` specifies and publishes it at a public URL. Players get an eight-week cholera-response strategy game with three unequal districts, six actions, and an ending that scores equity next to the town average. The next engineer gets a pure TypeScript rules module that tests and a replay CLI pin to the PRD's numbers.
The program enforces one rule. Every number the player sees comes from `src/game/`, and the PRD's reference figures are locked by tests before any UI exists.
PRs in stack order are ATF-1, ATF-2, ATF-3, ATF-4, ATF-5, ATF-6, and ATF-7.

## How to read this

One box is one unit of work. Every box names the evidence that checks it. A nested box is a sub-step of the box above it. Check a box only when its evidence exists, a file, a log line, a screenshot, a test run, or a SHA. The body is a how-to. The appendices explain and record.

The program runs `skill://poteto-mode/playbooks/autopilot-stack.md`. The work is sequenced, and merging the last link deploys a public site, so the operator lands the whole stack. Every PR, ATF-1 through ATF-7, is the operator's item and stops at stack-ready. The course abstract and the final upload of the gameplay video are the operator's own work and sit outside the stack.

Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

## Program checklist

### Arm the program

- [ ] State the protocol and this plan to the operator, then stop. Start execution only on the operator's explicit go.
- [ ] Read these at program start. Re-read them at every tick.
  - [ ] `skill://poteto-mode/playbooks/autopilot-stack.md`
  - [ ] `skill://poteto-mode/playbooks/autopilot-full.md`
  - [ ] `skill://swarm`
  - [ ] `skill://poteto-mode/playbooks/opening-a-pr.md`
  - [ ] `skill://poteto-mode/playbooks/shipping.md`
  - [ ] `skill://poteto-mode/references/bugbot-triage.md`
  - [ ] `skill://pstack-omp`
  - [ ] `skill://show-me-your-work`
- [ ] Create the repository before any owner starts. `/Users/yifanshi` is itself a git work tree, so a commit made without this step lands in the home-directory repository.
  - [ ] Run `git init -b main` in `/Users/yifanshi/Projects/anth265`. Evidence is `git rev-parse --show-toplevel` printing `/Users/yifanshi/Projects/anth265`.
  - [ ] Move the PRD to `docs/PRD.md`, commit it as the root commit, and record the SHA.
  - [ ] Run `gh repo create yshiproto/after-the-flood --public --source . --remote origin --push`. Evidence is the repository URL. The name and the public visibility are defaults. The operator can name another owner, another name, or a private repository, and a private repository then needs a paid plan or itch.io for the public URL.
- [ ] On the operator's go, arm the audit tick on root-controlled hourly timing with `/loop 1h`, using the tick prompt below. Never leave the cadence to memory.
- [ ] Use this tick prompt, verbatim. "Re-read the execution playbook. Audit the operation against it and fix drift in this tick. Probe every active lane and judge progress by side effects only. Stand down a stuck lane and dispatch its replacement now. Then post a short status message to the operator in chat only when the audit found a tracked change that no earlier status message reported, such as a PR opened, a code-ready head, a round launched or closed, a verdict, a merge, a stuck agent and the action taken, a blocker added or cleared, or a decision only the operator can make. Name every such change and nothing else. Do not repeat a table, the merged list, or an unchanged blocker. If the audit found none, end the turn with no reply text. Either way, log this tick's row in your decision trail. The row names the items reported, or none."
- [ ] At every tick, read trunk's tuning constants with `git show origin/main:src/game/config.ts` and compare them with sections 4 and 5 of `docs/PRD.md`. The PRD allows a rebalance only together with its tests, so a changed constant without a changed test is drift.
- [ ] On the operator's hold or stand-down, send every owner a zero-writes order at once with `write agent://<id>`.

### Spawn owners

- [ ] Start one owner per PR through the active adapter's **Long-lived owner** protocol, as a non-isolated `poteto-agent`, with the full lifecycle that Autopilot-stack names. Owners report STACK-READY, never merge, and never rebase onto another branch.
- [ ] Follow this dependency graph. Each owner branches from its parent's branch, per Autopilot-stack step 1.
  - [ ] ATF-1 is first and branches from `main`.
  - [ ] ATF-2 after ATF-1.
  - [ ] ATF-3 after ATF-2.
  - [ ] ATF-4 and ATF-5 are independent of each other. Both branch from ATF-3 and run in parallel. The root appends ATF-4 first, then rebases ATF-5 onto ATF-4.
  - [ ] ATF-6 after ATF-5.
  - [ ] ATF-7 after ATF-6.
- [ ] Hold the file boundaries. ATF-4 and ATF-5 run at the same time, so their write sets are disjoint by design.
  - [ ] ATF-4 touches only `src/game/narrative.ts`, `src/content/**`, `src/app/App.tsx`, `src/components/{TopBar,TitleScreen,Tutorial,HelpModal,ModelExplainer,Sources,Results,WeekReport,ActionCard}.tsx`, and `src/tests/{narrative,copy}.test.ts`.
  - [ ] ATF-5 touches only `src/game/storage.ts`, `src/app/useGame.ts`, `src/components/{EndWeekBar,CampaignControls,LoadErrorNotice}.tsx`, `src/tests/storage.test.ts`, and `tests/e2e/persistence.spec.ts`.
  - [ ] Only ATF-1 edits `src/game/{types,config,initialState,actions,simulation,scoring}.ts`. A later PR that needs a rules change stops and reports it to the root.
- [ ] Hold the review gate. ATF-2, ATF-3, ATF-4, ATF-5, ATF-6, and ATF-7 wait for the operator's review in chat with screenshots and a video before the operator lands them. ATF-1 changes no interaction.

### PR mechanics, for every PR

- [ ] Resolve the forge once. Default to `gh`. If `command -v origin` succeeds and Origin can resolve the repository, use `origin pr` for every PR operation. Record any fallback to `gh`. Never require `gt`. At plan time `command -v origin` printed nothing, so the forge is `gh`.
- [ ] Open the PR ready, never draft, per **Opening a PR**. Use `gh pr create --base <parent-branch>`. ATF-1 targets `main`. Every other PR targets its parent's branch.
- [ ] Run `npm run lint` and `npm run typecheck` once before the PR-facing push. Push with hooks on.
- [ ] On a code diff, run the **fable-deslop** skill (`skill://fable-deslop`) before each commit when `rpce-cli` is configured, and otherwise skip it with a one-line note. Run the **no-comments** skill (`skill://no-comments`) before review.
- [ ] Triage every Bugbot and security-reviewer comment per `skill://poteto-mode/references/bugbot-triage.md`. If Bugbot is not installed on the new repository, record that in the PR once.
- [ ] Leave rebases to the root. Per Autopilot-stack step 2, the root is the only writer of the chain's topology. An owner resolves its own slice when the root's rebase conflicts.

### Verdict and merge, for every PR

- [ ] A full swarm runs once, at the code-ready head. Another full swarm runs only for new behavior, a redesign, or a large new diff. A rebase, a merge-conflict resolution, or a minor fix gets a single verifier at the new head. Run each full swarm per the **swarm** skill. One gates lane runs `npm run lint`, `npm run typecheck`, and `npm test`. The ten live lanes come from the PR's **Verify, live** block. The perf lane comes from its **Verify, perf** block. Two audit lanes read the diff and the receipts and distrust the PR body. One audit lane checks rules fidelity against sections 4 to 6 and 11 of `docs/PRD.md`. The other checks copy against the ethics rules in section 9. The root audits the receipts in the stack-ready report before the verdict.
- [ ] Clean only when every lane is `PASS`. Findings go back to the owner, including a defect that a lane filed as a note. A new head gets a fresh verdict, except for results that stay valid under the patch-id rule in `skill://poteto-mode/playbooks/shipping.md`.
- [ ] Append each clean PR in dependency order with `gh pr edit <pr> --base <parent-branch>`. Before trusting a verdict after a chain rebase, compare `git patch-id` at the verdict SHA with the current head, per step 3 of `skill://poteto-mode/playbooks/shipping.md`. Once the operator starts landing, nobody writes to the chain except the post-merge retarget that Shipping allows.

### Boot recipe, for every live lane

Each live lane runs in its own worktree at the PR head. ATF-1 lanes drive a CLI through `bash`. Every other PR drives the browser through the `eval` tool's `browser` object, at a 1280 by 720 viewport unless the lane says otherwise.

- [ ] `git fetch origin <head-branch> && git checkout <head SHA>`.
- [ ] Run `npm ci`. For ATF-1, the lane then runs `npx tsx scripts/replay.ts <route>` directly. For every other PR, start `npm run dev -- --port <5180 + lane number> --strictPort` as a named `bash` service with the ready log pattern `Local:`. Perf lanes and ATF-7 lanes use `npm run build && npx vite preview --port <5180 + lane number> --strictPort` instead.
- [ ] Deliver input only through `browser` clicks, key presses, and viewport changes. The read-only diagnostics are the console log, `window.__atf` and the panel at `?debug=1`, `localStorage`, and `performance` entries. Never call into `window.__atf` to change state.
- [ ] Save every screenshot or CLI transcript to `/tmp/swarm-<pr-id>/worker-<n>/<slug>` and return the paths with the report.

## Build the deterministic game core and replay CLI (ATF-1)

**Depends on.** None.

**Files.**

- [ ] Create `package.json` with the scripts `dev`, `build`, `preview`, `test`, `lint`, `typecheck`, and `replay`. Dependencies are Vite, React, TypeScript, Vitest, ESLint, and `tsx`.
- [ ] Create `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, and `src/app/App.tsx`. `App.tsx` renders only the title text in this PR.
- [ ] Create `src/game/types.ts`, `src/game/config.ts`, `src/game/initialState.ts`, `src/game/actions.ts`, `src/game/simulation.ts`, and `src/game/scoring.ts`.
- [ ] Create `scripts/replay.ts`.
- [ ] Create `routes/reference.json`, `routes/no-codesign.json`, `routes/do-nothing.json`, `routes/ignore-harbor.json`, `routes/delivery-only.json`, `routes/guards.json`, `routes/care-only.json`, `routes/codesign-bonus.json`, `routes/undo.json`, and `routes/double-continue.json`.
- [ ] Create `src/tests/simulation.test.ts`, `src/tests/actions.test.ts`, `src/tests/scoring.test.ts`, and `src/tests/routes.test.ts`.
- [ ] Create `LICENSE` with the MIT text and `.gitignore`.

**Build.**

- [ ] Define the data shape in `src/game/types.ts` before any logic. The shape below is the contract every later PR consumes.

```ts
type DistrictId = "harbor" | "market" | "ridge";
type ActionKind = "repairWater" | "improveSanitation" | "treatmentPoint" | "waterDelivery" | "orsSupplies" | "coDesign";
type Command =
	| { type: "act"; kind: ActionKind; district: DistrictId }
	| { type: "undo" }
	| { type: "endWeek" }
	| { type: "continue" }
	| { type: "reset" };
type Phase = "planning" | "report" | "results";
type District = { id; name; population; permanentWater; sanitation; baseCareCapacity; newTreatmentCapacity;
	exposureMultiplier; temporaryWater; temporaryORSCapacity; treatmentPointBuilt; coDesignDone; coDesignBonusPending };
type GameState = { phase; week; credits; supplyKits; actionPoints; collaboration; districts: Record<DistrictId, District>;
	weeklyActions: Action[]; history: WeekReport[]; cumulativeUntreated; undoStack: Snapshot[]; saveVersion: 1 };
type Snapshot = Omit<GameState, "undoStack">;
```

- [ ] Put every constant from PRD sections 4 to 6 in `src/game/config.ts`. That covers district start values, the grant, the kit cap, the 0.045 rate, the 0.70 and 0.25 prevention weights, and the five ending thresholds.
- [ ] Define `ACTIONS` in `src/game/actions.ts` as a `Record<ActionKind, ActionSpec>` registry. Each spec holds its credit and kit cost, `durability` (`permanent` or `temporary`), its limit rule, and an `apply` function. `canApplyAction` and `applyAction` read the registry. No `switch` on action kind exists outside it.
- [ ] Derive the once-per-week rule from `weeklyActions` instead of a second set of flags. The temporary fields reset in `continueFromReport`, and nothing else needs to stay in sync with them.
- [ ] Implement `canApplyAction(state, action): { allowed: boolean; reason?: string }` and `applyAction(state, action): GameState`. `applyAction` returns the input state unchanged when the action is not allowed. It pushes a `Snapshot` onto `undoStack` before applying.
- [ ] Implement `projectWeek(state)` in `src/game/simulation.ts` with the section 6.1 formulas. `resolveWeek(state)` calls `projectWeek`, stores an immutable `WeekReport`, adds to `cumulativeUntreated`, clears `undoStack`, and sets `phase` to `report`. The UI shows the same `projectWeek` result as its estimate, so a projection and the report it predicts cannot disagree.
- [ ] Implement `continueFromReport(state)`. It returns the state unchanged unless `phase` is `report`. After Week 8 it sets `phase` to `results`. Otherwise it clears temporary effects and `weeklyActions`, adds 16 credits and 3 kits capped at 15, resets AP to 2, and increments the week. The phase check makes a second call a no-op, which is how the game never grants twice.
- [ ] Implement `undo(state)`, which pops one snapshot in `planning` and does nothing in any other phase.
- [ ] Implement `evaluateEnding(state)` in `src/game/scoring.ts`. It returns the five targets with value, threshold, and pass flag, plus the tier.
- [ ] Implement `step(state, command)` as the one entry point that maps a `Command` to the functions above. The replay CLI, the tests, and the React reducer in ATF-3 all call `step`.
- [ ] Write `scripts/replay.ts`. It reads a route file of `Command[]`, runs it through `step`, and prints one line per week with credits, kits, AP, collaboration, per-district new and untreated cases, town water, and the gap. It prints `blocked <kind> <district> <reason>` for a refused action and ends with the ending JSON. `--bench <n>` runs the route n times in-process and prints the median milliseconds.

**You see.**

- [ ] `npm run replay -- routes/reference.json` ends with a Week 8 line that reads `new=10 untreated=2 water=86% gap=10pp collab=55`, and the ending JSON has `"tier":"equitableRecovery"`.
- [ ] `npm test` passes, and its output names each of the 12 acceptance tests from PRD section 11.1 that this PR covers.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] `src/tests/simulation.test.ts` covers acceptance tests 1, 2, 4, 5, and 7. Test 2 asserts Harbor 8 new and 8 untreated, Market 6 and 4, Ridge 2 and 0, and the town at 16 and 12. Run `npm test -- simulation`.
- [ ] `src/tests/actions.test.ts` covers acceptance tests 3, 6, 8, 9, and 11, plus the clamp to 100 for water and sanitation. Run `npm test -- actions`.
- [ ] `src/tests/scoring.test.ts` covers acceptance test 10 with each of the five thresholds at the boundary value and one step past it. Run `npm test -- scoring`.
- [ ] `src/tests/routes.test.ts` replays every route file and asserts the final numbers that Appendix A lists. Run `npm test -- routes`.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Ten lanes on `task (anthropic/claude-sonnet-5-5:high)` at the PR head, per the boot recipe, through `bash`.

- [ ] Lane 1. Regression lane against trunk. Run `npx tsx scripts/replay.ts routes/reference.json` at trunk and at head. Trunk has only the PRD, so record that the script is missing there, and gate the head's full eight-week run. Save `replay-reference.txt`. Pass when the Week 8 line reads `new=10 untreated=2 water=86% gap=10pp collab=55`, the tier is Equitable Recovery, and credits never print below 0.
- [ ] Lane 2. Replay `routes/do-nothing.json`. Save `replay-do-nothing.txt`. Pass when Week 1 prints Harbor 8 and 8, Market 6 and 4, and Ridge 2 and 0, and the ending has 0 targets met.
- [ ] Lane 3. Replay `routes/ignore-harbor.json`. Save `replay-ignore-harbor.txt`. Pass when the ending shows town water 76% passing, the gap at 80 points failing, 2 targets met, and Unfinished Recovery.
- [ ] Lane 4. Replay `routes/no-codesign.json`. Save `replay-no-codesign.txt`. Pass when the ending shows collaboration 45 failing, 4 targets met, and Partial Stabilization.
- [ ] Lane 5. Replay `routes/delivery-only.json`. Save `replay-delivery-only.txt`. Pass when every week prints Harbor at 7 new cases, the town at 15 new and 11 untreated, and permanent Harbor water stays at 20%.
- [ ] Lane 6. Replay `routes/guards.json`, which tries a repair with too few credits, ORS with too few kits, a second treatment point, a second co-design, a third action in one week, a second delivery in one week, and an action during `report`. Save `replay-guards.txt`. Pass when each attempt prints a `blocked` line with a reason and the next week line shows unchanged credits, kits, and AP.
- [ ] Lane 7. Replay `routes/care-only.json`, a Harbor treatment point and Market ORS in Week 1. Save `replay-care-only.txt`. Pass when Week 1 prints the town at 16 new and 2 untreated.
- [ ] Lane 8. Replay `routes/codesign-bonus.json`, a Harbor co-design followed by two Harbor sanitation actions. Save `replay-codesign-bonus.txt`. Pass when Harbor sanitation goes 25 to 55 to 80 and collaboration reads 55.
- [ ] Lane 9. Replay `routes/undo.json`, two actions, two undos, one more undo, then End Week and undo. Save `replay-undo.txt`. Pass when the state after two undos equals the Week 1 start, and the undo after End Week leaves the stored report unchanged.
- [ ] Lane 10. Replay `routes/double-continue.json`, the reference route with every `continue` sent twice. Save `replay-double-continue.txt`. Pass when the output matches `replay-reference.txt` line for line.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] Metric. Median milliseconds for one full eight-week reference campaign through `step`, in-process. Trunk lacks the feature, so the diff-added work is the campaign itself, and the end state the user waits for is the CLI's exit.
- [ ] Probe. Run `npx tsx scripts/replay.ts routes/reference.json --bench 500` at head, and time the plain replay command with `/usr/bin/time`. At trunk, run the same command and record that it does not exist.
- [ ] Baseline. Record trunk as having no simulation, with the command output as evidence.
- [ ] Rule. Fail when the median campaign exceeds 2 ms or the plain replay command takes longer than 3 s of wall time.

**Review gate.** None. ATF-1 is not review-gated.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done, or recorded as not installed.
- [ ] The root rebased the link onto its parent after the verdict, and `git patch-id` is unchanged.
- [ ] The root appends ATF-1 to the stack on `main`, and the operator lands it bottom-up.

## Draw the isometric town and select districts (ATF-2)

**Depends on.** ATF-1.

**Files.**

- [ ] Create `src/graphics/isometric.ts`, `src/graphics/drawMap.ts`, and `src/graphics/assets.ts`.
- [ ] Create `src/components/GameMap.tsx`, `src/components/DistrictTabs.tsx`, `src/components/DistrictPanel.tsx`, and `src/components/DebugPanel.tsx`.
- [ ] Create `src/styles/tokens.css` and `src/styles/app.css`.
- [ ] Create `src/tests/isometric.test.ts`.
- [ ] Edit `src/app/App.tsx`.

**Build.**

- [ ] In `src/graphics/isometric.ts`, implement `toScreen(column, row)` with the section 8.3 formulas, its inverse `toTile(x, y)`, and a diamond hit test. `districtOf(column)` maps columns 0 to 5 to Harbor, 6 to 10 to Market, and 11 to 15 to Ridge.
- [ ] In `src/graphics/drawMap.ts`, draw 192 tiles back-to-front by `row + column`, then roads, shoreline, houses, the clinic marker, the sanitation marker, and pumps at (2,8), (8,8), and (13,7). Draw the selected district's outline and the hovered tile's highlight last. Every shape is programmatic, with no image files.
- [ ] `GameMap.tsx` sizes the canvas with a `ResizeObserver` and scales its backing store by `devicePixelRatio`. A click inside the grid selects the tile's district. A click outside the grid does nothing. Hover shows the tile and district name.
- [ ] `DistrictTabs.tsx` follows the ARIA tabs pattern with arrow-key focus. It shares the selected district with the map.
- [ ] `DistrictPanel.tsx` shows population, permanent and effective water, sanitation, weekly care capacity, projected new and untreated cases from `projectWeek`, and one context sentence. Case numbers carry the label "fictional estimates".
- [ ] At `?debug=1`, `DebugPanel.tsx` shows raw district state, and `window.__atf` exposes read-only state plus `redraw(n)`, which returns the median `drawMap` milliseconds over n draws.

**You see.**

- [ ] At 1280 by 720, the map shows three column bands. Clicking the tile at (2,8) outlines Harbor, and the panel reads population 180, water 20%, sanitation 25%, care 0, and projected 8 new and 8 untreated.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] `src/tests/isometric.test.ts` checks that `toTile(toScreen(c, r))` returns (c, r) for all 192 tiles, that points just outside a diamond map to the neighbor or to nothing, and that `districtOf` covers every column exactly once. Run `npm test -- isometric`.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Ten lanes on `task (anthropic/claude-sonnet-5-5:high)` at the PR head, per the boot recipe.

- [ ] Lane 1. Regression lane against trunk. Load the app at trunk and at head. Trunk renders only the title, so record that and gate the head's map and Harbor selection. Save `map-harbor.png`. Pass when the head shows the map and a click at (2,8) produces the Harbor panel values in **You see**.
- [ ] Lane 2. Click tiles (8,8) and (13,7). Save `map-market-ridge.png`. Pass when Market reads 240, 55%, 45%, care 2, and projected 6 and 4, and Ridge reads 180, 85%, 75%, care 3, and projected 2 and 0.
- [ ] Lane 3. Hover tile (0,0), then move the pointer off the canvas. Save `map-hover.png`. Pass when the tile highlights and the label reads Harbor, and both clear after the pointer leaves.
- [ ] Lane 4. Click the center of tiles (5,6) and (6,6), then a transparent canvas corner. Save `map-boundary.png`. Pass when the clicks select Harbor and then Market, and the corner click leaves Market selected.
- [ ] Lane 5. Use only the keyboard. Tab to the district tabs and press Right Arrow twice. Save `tabs-keyboard.png`. Pass when the selection moves Harbor, Market, Ridge, the map outline follows, and a focus ring is visible.
- [ ] Lane 6. Emulate a device scale factor of 2. Save `map-dpr2.png`. Pass when the canvas `width` attribute equals twice its CSS width and tile edges show no blur in the screenshot.
- [ ] Lane 7. Resize the viewport from 1280 by 720 to 1024 by 768. Save `map-1024.png`. Pass when the map redraws without stretching, the selection persists, and `document.documentElement.scrollWidth <= innerWidth`.
- [ ] Lane 8. Load `?debug=1`. Save `map-landmarks.png`. Pass when pumps appear at (2,8), (8,8), and (13,7), the clinic and sanitation markers are visible, and the debug panel's district values equal `src/game/config.ts`.
- [ ] Lane 9. Select each district in turn. Save `map-outline.png`. Pass when each outline encloses only its own column band and the previous outline disappears.
- [ ] Lane 10. Run lanes 2 to 5 again in one session and read the console. Save `map-console.png`. Pass when the console has no errors and no warnings.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] Metric. Median `drawMap` milliseconds over 100 redraws at 1280 by 720 with a device scale factor of 2, and milliseconds from navigation start to the first map draw. Trunk has no map, so both are diff-added work with absolute budgets.
- [ ] Probe. On the preview build, load `?debug=1`, call `window.__atf.redraw(100)` five times, and read `window.__atf.firstDrawMs`. At trunk, load the same URL and record that `window.__atf` is undefined.
- [ ] Baseline. Record trunk's result as no map, with the console output as evidence.
- [ ] Rule. Fail when the median draw exceeds 4 ms or the first draw happens later than 500 ms after navigation start.

**Review gate.** The operator reviews before merge.

- [ ] Copy the lane 1, 5, and 7 screenshots into `~/pstack-scratch/after-the-flood/media/atf-2-review-<slug>.png`.
- [ ] Record a 30 to 60 second video of mouse and keyboard district selection on a lane's checkout. Save it as `~/pstack-scratch/after-the-flood/media/atf-2-review.mp4`.
- [ ] Post the screenshots and the video in chat for the operator. Stop at stack-ready. Wait for the operator's click.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done, or recorded as not installed.
- [ ] The root rebased the link onto its parent after the verdict, and `git patch-id` is unchanged.
- [ ] The root appends ATF-2 to the stack on the ATF-1 branch, and the operator lands it bottom-up.

## Play the eight-week loop from the HUD (ATF-3)

**Depends on.** ATF-2.

**Files.**

- [ ] Create `src/app/useGame.ts`, a `useReducer` hook whose reducer is `step` from ATF-1.
- [ ] Create `src/components/TopBar.tsx`, `src/components/ActionPanel.tsx`, `src/components/ActionCard.tsx`, `src/components/EventLog.tsx`, `src/components/EndWeekBar.tsx`, `src/components/WeekReport.tsx`, and `src/components/Results.tsx`.
- [ ] Create `playwright.config.ts` and `tests/e2e/reference-route.spec.ts`.
- [ ] Edit `src/app/App.tsx`, `src/components/DistrictPanel.tsx`, and `package.json`.

**Build.**

- [ ] `TopBar.tsx` shows week, credits, supply kits, AP, and collaboration.
- [ ] `ActionCard.tsx` renders one card per entry in `ACTIONS`. Each card shows the exact cost, the word Permanent or Temporary with an icon, the expected change, and the projected new and untreated cases for the selected district after the action. A disabled card shows the reason from `canApplyAction` as visible text, linked by `aria-describedby`.
- [ ] `EndWeekBar.tsx` shows `Actions remaining: N`. When N is above 0, End Week asks for confirmation. When N is 0, End Week resolves at once.
- [ ] `WeekReport.tsx` is a modal dialog with focus inside it. It shows new cases by district, treated and untreated, the water gap labeled in percentage points, the recap of this week's actions, and the change from the prior week. Week 1 shows "first week" in place of a change. Only Continue closes it. Escape does not close it, because closing it advances the week.
- [ ] `Results.tsx` shows the tier, the five targets with values and thresholds, a district comparison table, and Replay.
- [ ] `EventLog.tsx` lists each action with the credits and kits it spent, grouped by finalized week.
- [ ] `tests/e2e/reference-route.spec.ts` plays `routes/reference.json` through the UI with Playwright and asserts the Results values.

**You see.**

- [ ] Playing the reference route by clicks ends on Results with Equitable Recovery, 86% water, a 10-point gap, 10 new cases, 2 untreated, and collaboration 55.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] `tests/e2e/reference-route.spec.ts` gains the reference route and the ignore-Harbor route, each asserting the final tier and the five values. Run `npx playwright test reference-route --project=chromium`.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Ten lanes on `task (anthropic/claude-sonnet-5-5:high)` at the PR head, per the boot recipe.

- [ ] Lane 1. Regression lane against trunk. Run the reference route by clicks at trunk and at head. Trunk has selection but no actions, so record that, and gate the head's full run plus the Results screen. Save `ref-results.png`. Pass when Results shows the values in **You see**.
- [ ] Lane 2. Select Harbor and read the Repair water card. Save `card-repair-harbor.png`. Pass when the card shows 35 credits, Permanent, plus 30 points of safe water, and a projected Harbor change from 8 to 6 new cases, and the Week 1 report after applying it shows Harbor at 6.
- [ ] Lane 3. Play the reference route's Week 1, then repair Harbor water in Week 2, which leaves 8 credits and 1 AP. Click Repair water again. Save `card-disabled.png`. Pass when the card is disabled with a visible reason that names the credit shortfall and the top bar values do not change.
- [ ] Lane 4. With 1 AP left, click End Week, cancel, then confirm. Save `endweek-confirm.png`. Pass when the dialog reads `Actions remaining: 1`, cancel keeps the planning phase, and a click with 0 AP shows no dialog.
- [ ] Lane 5. End Week 1 and Week 2. Save `report-week2.png`. Pass when the report shows the district table, treated and untreated, the gap in percentage points, the recap, and a change column, and the action cards cannot receive a click while the report is open.
- [ ] Lane 6. Order an emergency water delivery to Harbor in Week 1, then continue to Week 2. Save `temporary-expiry.png`. Pass when the Week 1 report shows Harbor effective water 45% against permanent 20%, and the Week 2 panel shows effective 20% with the delivery card enabled again.
- [ ] Lane 7. Double-click Continue on the Week 1 report. Save `grant-once.png`. Pass when the top bar goes from the post-action credits plus 16 exactly once, kits rise by 3 and stop at 15, AP is 2, and the week is 2.
- [ ] Lane 8. Play the ignore-Harbor route by clicks. Save `ignore-harbor-results.png`. Pass when Results shows Unfinished Recovery with 2 of 5 met and the comparison table shows Harbor at 20% water.
- [ ] Lane 9. Take four actions across two weeks and read the event log. Save `event-log.png`. Pass when each entry shows its credits and kits and the Week 1 entries remain after Week 2 ends.
- [ ] Lane 10. Play the do-nothing route, then click Replay. Save `replay-new-campaign.png`. Pass when Week 8 routes to Results with Unfinished Recovery and 0 of 5 met, and Replay starts Week 1 with 90 credits and 10 kits.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] Metric. Interaction duration from the Event Timing API (`PerformanceObserver` with `type: "event"`) for a district tab click, measured at trunk and head, and for an action card click, which exists only at head.
- [ ] Probe. On the preview build, run 30 district tab clicks at trunk and at head, interleaved in batches of 10. Then run 30 action and undo pairs at head. Record p95 for each.
- [ ] Baseline. Record trunk's district click p95 first.
- [ ] Rule. Fail when the head's district click p95 exceeds trunk's by more than 8 ms, or the action click p95 exceeds 50 ms.

**Review gate.** The operator reviews before merge.

- [ ] Copy the lane 1, 2, 5, and 8 screenshots into `~/pstack-scratch/after-the-flood/media/atf-3-review-<slug>.png`.
- [ ] Record a 30 to 60 second video of one week played, the report, and Continue, on a lane's checkout. Save it as `~/pstack-scratch/after-the-flood/media/atf-3-review.mp4`.
- [ ] Post the screenshots and the video in chat for the operator. Stop at stack-ready. Wait for the operator's click.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done, or recorded as not installed.
- [ ] The root rebased the link onto its parent after the verdict, and `git patch-id` is unchanged.
- [ ] The root appends ATF-3 to the stack on the ATF-2 branch, and the operator lands it bottom-up.

## Teach the model and credit the sources (ATF-4)

**Depends on.** ATF-3.

**Files.**

- [ ] Create `src/game/narrative.ts`, `src/content/copy.ts`, and `src/content/sources.ts`.
- [ ] Create `src/components/TitleScreen.tsx`, `src/components/Tutorial.tsx`, `src/components/HelpModal.tsx`, `src/components/ModelExplainer.tsx`, and `src/components/Sources.tsx`.
- [ ] Create `src/tests/narrative.test.ts` and `src/tests/copy.test.ts`.
- [ ] Edit `src/app/App.tsx`, `src/components/TopBar.tsx`, `src/components/WeekReport.tsx`, `src/components/ActionCard.tsx`, and `src/components/Results.tsx`.

**Build.**

- [ ] `App.tsx` routes between the title, the game, and the sources screen. Play starts a campaign and opens the tutorial. The tutorial's first screen has Skip, so a player reaches planning in two clicks.
- [ ] `Tutorial.tsx` has four steps that cover district selection, AP, temporary and permanent actions, and End Week, plus the disclaimer from PRD section 9. Help in `TopBar.tsx` reopens it.
- [ ] `narrative.ts` returns the opening line and the beats for Weeks 2, 4, and 6 verbatim from PRD section 6.5. Every other week gets an educational note keyed by the actions taken. `WeekReport.tsx` shows the note.
- [ ] `ActionCard.tsx` gains each action's explanation from `copy.ts`. ORS text says it does not reduce new infections. Treatment point text says it represents access to rehydration and referral. Co-design text names residents as collaborators with expertise.
- [ ] A **How the model works** link sits next to every projected case number and opens `ModelExplainer.tsx`, which states the formulas in words and labels the constants as invented.
- [ ] `Sources.tsx` holds the four Chicago references from PRD section 12 with working links, the disclaimer, acknowledgments, and the MIT license. The title screen, Help, and Results each link to it.
- [ ] `Results.tsx` gains a constructive explanation per tier and two reflection questions.
- [ ] Overlays close on Escape and return focus to the control that opened them. The week report keeps the ATF-3 rule.
- [ ] `src/tests/copy.test.ts` scans every string in `src/content/` and `src/game/narrative.ts` for the banned terms in PRD section 9, starting with "dirty", "bad neighborhood", and "buy trust". A new banned term is one line in the test's list.

**You see.**

- [ ] The title screen shows the premise, Play, How to Play, and Sources. Play followed by Skip reaches the planning screen.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] `src/tests/narrative.test.ts` asserts the exact beat strings for Weeks 2, 4, and 6 and a note for every week. `src/tests/copy.test.ts` fails on a planted banned term. Run `npm test -- narrative copy`.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Ten lanes on `task (anthropic/claude-sonnet-5-5:high)` at the PR head, per the boot recipe.

- [ ] Lane 1. Regression lane against trunk. Load the app and count clicks to the planning screen at trunk and at head. Trunk opens straight into planning with no title, so record that, and gate the head's title screen and its two-click start. Save `title-two-clicks.png`. Pass when Play then Skip reaches planning at head.
- [ ] Lane 2. Step through all four tutorial steps, press Escape, then reopen with Help. Save `tutorial.png`. Pass when the steps cover the four topics, the disclaimer text matches PRD section 9, Escape closes the tutorial, and Help reopens it.
- [ ] Lane 3. Play to the Week 6 report. Save `narrative-week6.png`. Pass when the Week 2, 4, and 6 reports show the PRD section 6.5 beats verbatim and the first planning screen shows the opening line.
- [ ] Lane 4. Open **How the model works** from the district panel. Save `model-explainer.png`. Pass when the explainer states the formulas in words, calls the constants invented, and closes on Escape with focus back on the link.
- [ ] Lane 5. Open Sources from the title, from Help, and from Results. Save `sources.png`. Pass when all three open the same screen with four references, the disclaimer, acknowledgments, and the license, and each reference link returns HTTP 200 by `curl -sIL`.
- [ ] Lane 6. Apply each of the six actions once and read its card and the following report note. Save `action-notes.png`. Pass when the ORS text says it does not reduce new infections and every report note matches the actions taken.
- [ ] Lane 7. Read the co-design card and its report note. Save `codesign-copy.png`. Pass when the text describes residents as collaborators with expertise and says nothing about buying trust.
- [ ] Lane 8. Reach each tier with `routes/reference.json`, `routes/no-codesign.json`, and `routes/do-nothing.json` by clicks. Save `tiers.png`. Pass when each tier shows its own constructive explanation, the district numbers, and two reflection questions, and no text frames a district as a winner or loser.
- [ ] Lane 9. Read every modal, report, and ending on the reference and ignore-Harbor routes. Save `copy-sweep.png`. Pass when no visible text contains a banned term and `npm test -- copy` passes.
- [ ] Lane 10. Press Escape on the week report, the tutorial, Help, Sources, and the explainer. Save `escape-behavior.png`. Pass when each overlay closes except the week report, which stays open with focus on Continue.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] Metric. Gzipped bytes of the production JavaScript, at trunk and at head. Also milliseconds from navigation start to the first interactive control, Play at head and the first action card at trunk.
- [ ] Probe. Run `npm run build` and `cat dist/assets/*.js | gzip -9 | wc -c` at trunk and at head, alternating three times. Load the preview build five times per side, interleaved, and read the time until the control is visible and enabled.
- [ ] Baseline. Record the trunk bytes and the trunk first-control time first.
- [ ] Rule. Fail when the head's JavaScript grows by more than 15 KB gzipped or the median first-control time exceeds trunk's by more than 100 ms.

**Review gate.** The operator reviews before merge.

- [ ] Copy the lane 1, 3, 5, and 8 screenshots into `~/pstack-scratch/after-the-flood/media/atf-4-review-<slug>.png`.
- [ ] Record a 30 to 60 second video of the title, the tutorial, one report with a narrative beat, and the Sources screen, on a lane's checkout. Save it as `~/pstack-scratch/after-the-flood/media/atf-4-review.mp4`.
- [ ] Post the screenshots and the video in chat for the operator, and ask for a copy review against PRD section 9. Stop at stack-ready. Wait for the operator's click.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done, or recorded as not installed.
- [ ] The root rebased the link onto its parent after the verdict, and `git patch-id` is unchanged.
- [ ] The root appends ATF-4 to the stack on the ATF-3 branch, and the operator lands it bottom-up.

## Save, resume, undo, and reset the campaign (ATF-5)

**Depends on.** ATF-3. The root stacks it on ATF-4 at append time.

**Files.**

- [ ] Create `src/game/storage.ts`, `src/components/CampaignControls.tsx`, and `src/components/LoadErrorNotice.tsx`.
- [ ] Create `src/tests/storage.test.ts` and `tests/e2e/persistence.spec.ts`.
- [ ] Edit `src/app/useGame.ts` and `src/components/EndWeekBar.tsx`.

**Build.**

- [ ] `storage.ts` exports `parseSave(raw: string)`, which returns either a `GameState` or an error. It checks `saveVersion === 1` and every field's type and range. It never throws. `saveGame(state)` writes `after-the-flood-save-v1`.
- [ ] `useGame.ts` loads the save once on start and writes it after every `step` that changes state. That covers each action, each report, and each continue. A failed parse shows `LoadErrorNotice.tsx` with "Save could not be loaded" and a New game button.
- [ ] `CampaignControls.tsx` sits in `EndWeekBar.tsx`. It holds Undo Last Action, disabled with a reason when `undoStack` is empty or the phase is not `planning`, and Reset Campaign, which asks for confirmation.

**You see.**

- [ ] Reloading the page in Week 3 after one action returns to Week 3 with 1 AP and the same credits.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] `src/tests/storage.test.ts` covers acceptance test 12. It round-trips states in `planning`, `report`, and `results` and rejects corrupt JSON, an unknown version, and an out-of-range field. Run `npm test -- storage`.
- [ ] `tests/e2e/persistence.spec.ts` reloads in each phase and asserts the restored phase. Run `npx playwright test persistence --project=chromium`.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Ten lanes on `task (anthropic/claude-sonnet-5-5:high)` at the PR head, per the boot recipe.

- [ ] Lane 1. Regression lane against trunk. Reach Week 3, take one action, and reload, at trunk and at head. Trunk returns to Week 1, so record that, and gate the head's resume. Save `resume-planning.png`. Pass when the head shows Week 3, 1 AP, and the same credits, kits, and district values.
- [ ] Lane 2. Reload while the Week 2 report is open, then click Continue. Save `resume-report.png`. Pass when the same report reappears and the Week 3 credits equal those of a run without the reload.
- [ ] Lane 3. Reach Results and reload. Save `resume-results.png`. Pass when Results reappears with identical values.
- [ ] Lane 4. Set `after-the-flood-save-v1` to `{"broken"` and reload. Save `corrupt-save.png`. Pass when the notice reads "Save could not be loaded", New game starts Week 1, and the console has no uncaught error.
- [ ] Lane 5. Set a save with `saveVersion` 2 and reload. Save `unknown-version.png`. Pass when the same notice appears.
- [ ] Lane 6. Take two actions and click Undo twice. Save `undo-two.png`. Pass when credits, kits, AP, collaboration, and district values equal the start of the week and Undo shows a disabled reason.
- [ ] Lane 7. End the week, continue, and look at Undo. Save `undo-boundary.png`. Pass when Undo is disabled and the previous week's report in history is unchanged.
- [ ] Lane 8. Click Reset Campaign, cancel, then reset and confirm. Save `reset-confirm.png`. Pass when cancel keeps the state and confirm shows Week 1 with 90 credits, and a reload stays at Week 1.
- [ ] Lane 9. Load the page, switch the browser offline through network emulation, and play two weeks. Save `offline-play.png`. Pass when both weeks resolve and `performance.getEntriesByType("resource").length` does not grow.
- [ ] Lane 10. Take one action, reload, and click Undo. Save `undo-after-reload.png`. Pass when the undo restores the start of the week.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] Metric. Action click p95 from the Event Timing API at trunk and at head. The save itself is diff-added work, measured as milliseconds per `saveGame` call and as save size in bytes at Week 8.
- [ ] Probe. On the preview build, run 30 action and undo pairs at trunk and at head, interleaved in batches of 10. At head, read `window.__atf.lastSaveMs` after each action and `localStorage.getItem("after-the-flood-save-v1").length` at Results.
- [ ] Baseline. Record trunk's action click p95 first.
- [ ] Rule. Fail when the head's action click p95 exceeds trunk's by more than 5 ms, a save exceeds 2 ms at p95, or the Week 8 save exceeds 64 KB.

**Review gate.** The operator reviews before merge.

- [ ] Copy the lane 1, 4, 6, and 8 screenshots into `~/pstack-scratch/after-the-flood/media/atf-5-review-<slug>.png`.
- [ ] Record a 30 to 60 second video of undo, reload, and reset on a lane's checkout. Save it as `~/pstack-scratch/after-the-flood/media/atf-5-review.mp4`.
- [ ] Post the screenshots and the video in chat for the operator. Stop at stack-ready. Wait for the operator's click.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done, or recorded as not installed.
- [ ] The root rebased the link onto ATF-4 after the verdict, and `git patch-id` is unchanged. A rebase conflict means the file boundaries failed, so the owner resolves it and a single verifier reruns.
- [ ] The root appends ATF-5 to the stack on the ATF-4 branch, and the operator lands it bottom-up.

## Meet the accessibility and layout bar (ATF-6)

**Depends on.** ATF-5.

**Files.**

- [ ] Edit `src/styles/tokens.css` and `src/styles/app.css`.
- [ ] Edit `src/graphics/drawMap.ts` and `src/graphics/assets.ts`.
- [ ] Edit components only for ARIA attributes, labels, and focus handling.
- [ ] Create `tests/e2e/a11y.spec.ts`.
- [ ] Edit `package.json` to add `@axe-core/playwright` and the Firefox and WebKit Playwright projects.

**Build.**

- [ ] At 1280 by 720, every action card and End Week fit in the viewport. At 1024 by 768, the side panel stacks below the map with no horizontal overflow.
- [ ] Every control has a visible focus ring, an accessible name, and a text alternative for its icon. Temporary and permanent effects differ by word and icon, not only by color.
- [ ] Body text meets a 4.5 to 1 contrast ratio.
- [ ] Under `prefers-reduced-motion`, the optional water sparkle and highlights do not animate.
- [ ] `assets.ts` gains original pixel-art landmarks. A repaired district shows a changed pump, and a district with a treatment point shows a clinic.
- [ ] `tests/e2e/a11y.spec.ts` runs axe on title, planning, report, results, and sources, and fails on any serious or critical violation.

**You see.**

- [ ] `npx playwright test a11y` passes on Chromium, Firefox, and WebKit.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] `tests/e2e/a11y.spec.ts` gains one axe case per screen. `tests/e2e/reference-route.spec.ts` gains the Firefox and WebKit projects. Run `npx playwright test`.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Ten lanes on `task (anthropic/claude-sonnet-5-5:high)` at the PR head, per the boot recipe.

- [ ] Lane 1. Regression lane against trunk. At 1280 by 720, play the reference route at trunk and at head and read every action button's bounding box. Save `fit-1280.png`. Pass when every head button lies inside the viewport and the head reaches the same Results values as trunk.
- [ ] Lane 2. Play one week at 1024 by 768. Save `stack-1024.png`. Pass when the panel stacks below the map and `document.documentElement.scrollWidth <= innerWidth`.
- [ ] Lane 3. Set the viewport to 640 by 360 with a device scale factor of 2, which matches 200% zoom at 1280 by 720, and play one full week. Save `zoom-200.png`. Pass when the week completes with no control out of reach.
- [ ] Lane 4. Play Week 1 with the keyboard only, from the title to the Week 2 planning screen. Save `keyboard-week.png`. Pass when every step works without the mouse and each focused control shows a ring.
- [ ] Lane 5. Run axe on title, planning, report, results, and sources. Save `axe-report.png`. Pass when no serious or critical violations remain.
- [ ] Lane 6. Run the axe color-contrast rule on every screen. Save `contrast.png`. Pass when the rule reports no body-text failures.
- [ ] Lane 7. Emulate `prefers-reduced-motion: reduce` and play one week. Save `reduced-motion.png`. Pass when `document.getAnimations().length` stays 0 and the map draws no animated frames.
- [ ] Lane 8. Take a grayscale screenshot of the action panel and the report. Save `grayscale.png`. Pass when temporary and permanent effects and pass and fail targets stay readable by text and icon.
- [ ] Lane 9. Run `npx playwright test reference-route --project=firefox --project=webkit` through `bash`. Save `cross-browser.txt`. Pass when both projects pass.
- [ ] Lane 10. Repair Harbor water and build a Harbor treatment point, then read the map and the panel. Save `landmarks-change.png`. Pass when the Harbor pump and clinic visibly change and the panel's text alternatives describe the new state.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] Metric. Median `drawMap` milliseconds over 100 redraws at 1280 by 720 with a device scale factor of 2, at trunk and at head.
- [ ] Probe. On the preview build, call `window.__atf.redraw(100)` five times per side, alternating trunk and head.
- [ ] Baseline. Record the trunk median first.
- [ ] Rule. Fail when the head median exceeds trunk's by more than 2 ms or exceeds 6 ms.

**Review gate.** The operator reviews before merge.

- [ ] Copy the lane 1, 2, 3, and 10 screenshots into `~/pstack-scratch/after-the-flood/media/atf-6-review-<slug>.png`.
- [ ] Record a 30 to 60 second video of a keyboard-only week at 1024 by 768 on a lane's checkout. Save it as `~/pstack-scratch/after-the-flood/media/atf-6-review.mp4`.
- [ ] Post the screenshots and the video in chat for the operator. Stop at stack-ready. Wait for the operator's click.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done, or recorded as not installed.
- [ ] The root rebased the link onto its parent after the verdict, and `git patch-id` is unchanged.
- [ ] The root appends ATF-6 to the stack on the ATF-5 branch, and the operator lands it bottom-up.

## Publish the build, the README, and the demo video (ATF-7)

**Depends on.** ATF-6.

**Files.**

- [ ] Create `README.md` and `.github/workflows/deploy.yml`.
- [ ] Create `scripts/record-demo.ts`.
- [ ] Edit `vite.config.ts` to set `base` to `/after-the-flood/` for production builds.
- [ ] Edit `playwright.config.ts` to read `PLAYWRIGHT_BASE_URL`.

**Build.**

- [ ] `README.md` gives `npm install`, `npm run dev`, `npm run test`, `npm run build`, and the deploy steps. It lists implemented and deferred features, states the MIT license, and lists third-party assets and fonts. The expected list is empty, because all art is programmatic and fonts come from the system stack.
- [ ] `deploy.yml` runs lint, typecheck, and tests on every pull request. On a push to `main` it builds and deploys to GitHub Pages with the official Pages actions. A landing on `main` is a deploy, so the operator's landing is the deploy gate.
- [ ] `scripts/record-demo.ts` plays a scripted run with Playwright video recording. The run compares emergency delivery with a permanent repair in Harbor. Then `ffmpeg` burns captions from a WebVTT file into a 60 to 90 second MP4 at `media/demo.mp4`. `ffmpeg` is at `/opt/homebrew/bin/ffmpeg` on this machine.

**You see.**

- [ ] A fresh browser context loads the preview build at `/after-the-flood/` with no failed requests and plays from the title to Results.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] `tests/e2e/reference-route.spec.ts` runs against the preview build under the `/after-the-flood/` base path. Run `npm run build && PLAYWRIGHT_BASE_URL=http://localhost:4173/after-the-flood/ npx playwright test reference-route`.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Ten lanes on `task (anthropic/claude-sonnet-5-5:high)` at the PR head, per the boot recipe.

- [ ] Lane 1. Regression lane against trunk. Build and serve under `/after-the-flood/` at trunk and at head, then load the title. Save `base-path.png`. Pass when trunk's failed asset requests are recorded and the head has zero failed requests and plays one week.
- [ ] Lane 2. In a fresh browser context, play the reference route on the preview build. Save `fresh-context-results.png`. Pass when Results shows Equitable Recovery with the ATF-3 values.
- [ ] Lane 3. Load the preview build, go offline, and finish the campaign. Save `offline-prod.png`. Pass when Results appears with no failed requests after the switch.
- [ ] Lane 4. Clone the PR head into `/tmp`, then run every README command as written. Save `readme-run.txt`. Pass when each command exits 0 and `npm run dev` prints `Local:`.
- [ ] Lane 5. Push the head and read the workflow run with `gh run list --branch <head-branch>`. Save `workflow-run.txt`. Pass when the pull request job passes and no deploy job ran.
- [ ] Lane 6. Read `README.md`, `LICENSE`, and the Sources screen together. Save `attribution.png`. Pass when the license, the asset list, the implemented and deferred feature list, and the disclaimer agree.
- [ ] Lane 7. Run `npx tsx scripts/record-demo.ts`, then `ffprobe media/demo.mp4`. Save `demo-frame.png`. Pass when the duration is between 60 and 90 seconds, captions appear in the frame, and the run shows a delivery and a repair.
- [ ] Lane 8. Open Sources from the title and from Results on the production build. Save `sources-prod.png`. Pass when both open and every reference link returns HTTP 200 by `curl -sIL`.
- [ ] Lane 9. Record every network request through one full run on the production build. Save `requests.txt`. Pass when every request is same-origin.
- [ ] Lane 10. Run `PLAYWRIGHT_BASE_URL=http://localhost:4173/after-the-flood/ npx playwright test --project=firefox --project=webkit` through `bash`. Save `cross-browser-prod.txt`. Pass when both projects pass.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] Metric. Gzipped bytes of the production JavaScript, and milliseconds from navigation start until Play is enabled under the DevTools Fast 4G profile, at trunk and at head. The deployed page is diff-added work with an absolute budget.
- [ ] Probe. Build both sides, then load each preview five times, alternating, with CPU throttling at 4x and the Fast 4G network profile.
- [ ] Baseline. Record the trunk bytes and median load time first.
- [ ] Rule. Fail when the head's JavaScript grows by more than 5 KB gzipped, its median load exceeds trunk's by more than 100 ms, or its median load exceeds 2000 ms.

**Review gate.** The operator reviews before merge.

- [ ] Copy the lane 1, 2, and 7 screenshots into `~/pstack-scratch/after-the-flood/media/atf-7-review-<slug>.png`.
- [ ] Send `media/demo.mp4` as the review video, and copy it to `~/pstack-scratch/after-the-flood/media/atf-7-review.mp4`.
- [ ] Post the screenshots, the video, and the README in chat for the operator. Say that landing ATF-7 deploys the public site once Pages is on. Stop at stack-ready. Wait for the operator's click.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done, or recorded as not installed.
- [ ] The root rebased the link onto its parent after the verdict, and `git patch-id` is unchanged.
- [ ] The root appends ATF-7 to the stack on the ATF-6 branch, and the operator lands it bottom-up.

## Build the immersive map and HUD (ATF-8)

**Depends on.** ATF-7.

**Files.**

- [ ] Create `src/graphics/camera.ts`, `src/graphics/geography.ts`, and `src/graphics/residents.ts`.
- [ ] Edit `src/graphics/isometric.ts`, `src/graphics/drawMap.ts`, and `src/graphics/assets.ts`.
- [ ] Edit `src/components/GameMap.tsx`, `src/components/DebugPanel.tsx`, `src/components/EventLog.tsx`, `src/app/App.tsx`, and `src/styles/app.css`.
- [ ] Extend `src/tests/isometric.test.ts`; add geography, residents, and immersive e2e tests. Edit old e2e tests only where the layout changes.

**Build.**

- [ ] Unit 1. Add a camera fitted to the viewport with clamped pan and zoom up to 2.5. Project and hit-test tiles with explicit heights. Cache static drawing offscreen. Add wheel, drag, arrow-key, and keyboard zoom controls, plus read-only camera, `redraw(n)`, and `staticRebuilds()` hooks at `?debug=1`. Gate with `npx vitest run isometric` and browser pan and zoom.
- [ ] Unit 2. Replace `STREETS` and scattered props with a seeded `Geography` of parcels, buildings, props, heights, seafront, and floodplain. Keep pumps at (2,8), (8,8), and (13,7). Harbor sits low and wet; Ridge rises above it. Gate with `npx playwright test reference-route --project=chromium` and neighborhood screenshots.
- [ ] Unit 3. Draw original buildings with walls, roofs, windows, doors, awnings, and readable signage. Cache props and buildings. Gate with a frame median under 8 ms at device pixel ratio 2 and no static rebuild during hover or selection.
- [ ] Unit 4. Derive residents with queue length `2 + round((100 - permanentWater) / 12)`. Show standing and walking residents, Harbor's damaged pump with sandbags, and standing water that recedes after repair. Under reduced motion nothing animates. Gate with an e2e repair test and zero document animations.
- [ ] Unit 5. Widen the town column, keep all six action cards visible, and overlay the event log at the map's bottom-left edge. Preserve every accessible name, role, projection, cost, disabled reason, keyboard path, and ATF-3 and ATF-6 lane predicate. Gate with an e2e test requiring the canvas box to cover at least 40% of 1280 by 720 and 30% of 1024 by 768.
- [ ] Unit 6. Draw exactly one permanent district name on the canvas, for the selected district, with its territory outline. Make canvas text at least 12 screen px. Keep overlays at most 5.0% of the canvas and its largest clear rectangle at least 90% at both viewports. A Harbor repair triggers one static rebuild, not three. Gate with the same e2e budget test and one full-week rebuild check.
- [ ] Keep rules in read-only `src/game/`. Use original art, show infrastructure damage rather than harm to residents, and label case numbers "fictional estimates."

**You see.**

- [ ] At 1280 by 720 the town occupies at least 40% of the viewport. Harbor is visibly wet and damaged, Ridge sits higher, residents stand and walk near pumps, and repair changes the pump and water. All six action cards remain visible beside the town.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] Run `npx vitest run isometric` with 192 tile round trips at zoom 1 and 2, offsets, and nonzero heights.
- [ ] Run `npm test -- geography residents`; two geography builds match exactly and queue length follows permanent water.
- [ ] Run `npx playwright test reference-route --project=chromium` and `npx playwright test immersive --project=chromium` at the unit gates. The immersive gate measures both canvas sizes, overlay coverage, the clear rectangle, font sizes, and rebuilds. Run `npx playwright test` on the final head.
- [ ] Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and `npm run replay -- routes/reference.json` before reporting.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Ten lanes on `task (anthropic/claude-sonnet-5-5:high)` at the PR head, per the boot recipe.

- [ ] Lane 1. Compare old and new 1280 by 720 planning screens and select Harbor. Save `atf-8-review-start-1280.png`. Pass when the canvas covers at least 40% of the viewport and the Harbor panel retains its original figures.
- [ ] Lane 2. Repair Harbor and add a treatment point. Save `atf-8-review-harbor-repair.png`. Pass when the pump changes, water recedes, the queue shrinks, and panel and text alternative agree.
- [ ] Lane 3. Zoom, drag, reset the camera, and click district tiles. Save `atf-8-review-camera.png`. Pass when picking still selects the correct district.
- [ ] Lane 4. Use only the keyboard to change districts, take two visible actions, end the week, continue, and reach Results. Save `atf-8-review-keyboard.png`. Pass when every control has a focus ring and the route completes.
- [ ] Lane 5. Resize to 1024 by 768 and select Ridge. Save `atf-8-review-1024.png`. Pass when the canvas covers at least 30% of the viewport, no horizontal overflow occurs, and Ridge stays selected.
- [ ] Lane 6. Inspect the six action cards at 1280 by 720 with the event log over the map's lower-left corner. Save `atf-8-review-visible-actions.png`. Pass when every card remains visible and the canvas covers at least 40% of the viewport.
- [ ] Lane 7. Play a week under reduced motion. Save `atf-8-review-reduced-motion.png`. Pass when `document.getAnimations()` stays empty, residents remain visible, and idle draws stop.
- [ ] Lane 8. Inspect a grayscale town, cards, and report. Save `atf-8-review-grayscale.png`. Pass when damage, durability, and target status read without color.
- [ ] Lane 9. Run axe on the planning screen with its visible action cards and inspect the selected district label. Save `atf-8-review-axe.png`. Pass when no serious or critical violation appears and only the selected district has a standing canvas label.
- [ ] Lane 10. Select all districts and read landmarks, debug state, and console. Save `atf-8-review-landmarks.png`. Pass when pump sites stay fixed, labels match selection, and the console is clean.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] Metric. Canvas box area as a share of the viewport at 1280 by 720 and 1024 by 768, overlay coverage and largest clear canvas rectangle at both widths, minimum DOM and canvas-drawn font size, DPR 2 animated-frame median, and static rebuilds through a full week.
- [ ] Probe. Read the canvas and viewport bounding boxes in the new e2e test. Rasterize only visible overlays drawn over the canvas and find the largest clear rectangle inside it. Interleave head and `origin/atf-7-publish` redraw probes after other browser work stops.
- [ ] Baseline. Record ATF-7 canvas coverage as 19.5% and the prior ATF-8 head as 5.8%. Its interface union was 72.0%, canvas text 7.27 px, and forced-paint frame median 7.5 ms. The old 43.5% and 25.1% prototype occlusion measures do not define the new budget.
- [ ] Rule. Fail when canvas coverage is below 40% at 1280 or 30% at 1024, overlay coverage exceeds 5.0%, the largest clear rectangle is below 90% of the canvas at either width, any text is below 12 px, the DPR 2 frame median exceeds 8 ms, or a Harbor repair triggers more than one static rebuild.

**Review gate.** The operator reviews before merge.

- [ ] Copy start, Harbor repair, 1024 by 768, visible actions, reduced-motion, and grayscale screenshots to `decision-log/media/` with the `atf-8-review-` prefix.
- [ ] Record a short video of town repair and the keyboard action path, and present the screenshots and video to the operator.
- [ ] Stop at code-ready and wait for the operator's review.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done, or recorded as not installed.
- [ ] The root checks patch-id after any rebase onto ATF-7.
- [ ] The operator lands ATF-8 after ATF-7; this owner never merges or deploys.

## Close the program

- [ ] Every box above is checked with its evidence.
- [ ] After the operator lands ATF-7 and gives a separate go for the deploy, run `gh api -X POST repos/yshiproto/after-the-flood/pages -f build_type=workflow`, then rerun the deploy workflow. Evidence is the Pages URL from `gh api repos/yshiproto/after-the-flood/pages`.
- [ ] In a fresh browser context, play the reference route on the public URL with `PLAYWRIGHT_BASE_URL=<pages URL> npx playwright test reference-route`. Evidence is the passing run and a Results screenshot.
- [ ] Hand the operator the two items outside the stack, the course abstract of about 500 words and the final upload of `media/demo.mp4`.
- [ ] Reply to the operator per the **ketchup** skill with links to the stack root and tip, a one-line verdict per link, and anything parked or excluded with the reason.

## Appendix A. Prototype evidence

One question needed an answer before the plan. Do the PRD's numbers hold, and can every ending tier happen? The prototype is a throwaway script, not a branch, so it has no SHA. It is `~/pstack-scratch/after-the-flood/verify-numbers.mjs`, and its output is `~/pstack-scratch/after-the-flood/verify-numbers.out`. It reimplements PRD sections 4 to 6 in plain JavaScript.

| Route | Town water | Gap | New | Untreated | Collaboration | Targets met | Tier |
|---|---:|---:|---:|---:|---:|---:|---|
| Week 1 baseline | 54% | 65 pp | 16 | 12 | 45 | n/a | n/a |
| do-nothing | 54% | 65 pp | 16 | 12 | 45 | 0 | Unfinished Recovery |
| reference | 86% | 10 pp | 10 | 2 | 55 | 5 | Equitable Recovery |
| no-codesign | 84% | 5 pp | 10 | 2 | 45 | 4 | Partial Stabilization |
| ignore-harbor | 76% | 80 pp | 13 | 8 | 55 | 2 | Unfinished Recovery |
| delivery-only | 54% | 65 pp | 15 | 11 | 45 | 0 | Unfinished Recovery |

The findings the plan depends on are listed here.

- The baseline matches PRD section 6.1 exactly. Harbor is 8 and 8, Market 6 and 4, Ridge 2 and 0.
- The reference route matches PRD section 6.4 and never runs credits below 0. Credits fall to exactly 0 after Week 2.
- The ignore-Harbor route passes the town-water target at 76% while the gap sits at 80 points. That is learning outcome 3 working as designed.
- Delivery plus ORS every week is impossible. It costs 7 kits a week against a grant of 3, and the kits run out in Week 2. The UI must explain kit limits on the disabled cards.
- An emergency delivery to Harbor lowers town cases by 1, from 16 to 15. The temporary effect is small by design.
- The reference route's town water is 85.5 before rounding. `Math.round` rounds it to 86. The ending target is 75, so the half-point case cannot change a tier.
- The smallest distance from any case estimate to a rounding boundary is 0.0021, on the delivery-only route. Floating-point error is near 1e-15, so the order of multiplication cannot change a result.
- The grid's footprint is 672 by 336 pixels before building height, from `(16 + 12) * 24` and `(16 + 12) * 12`. It fits beside a 360-pixel panel at 1280 by 720. This is arithmetic, not a render.

Questions that stay unproven are listed here.

- Whether a novice finishes in 10 to 15 minutes without help. Only a human playtest answers this, and it belongs to the operator after ATF-4.
- Safari behavior. WebKit in Playwright is not Safari, so a manual Safari pass belongs to the operator before the release.
- Whether the visual direction reads as "low-resolution-inspired" to the class. The ATF-2 and ATF-6 review gates put this in front of the operator.

## Appendix B. Alternatives rejected

- One PR per PRD milestone, P0 to P1. The PRD's P0 rows mix the rules, the map, and the HUD. Splitting by verifiable unit gives ATF-1 a CLI-only proof before any pixels exist, which the PRD's own handoff checklist asks for.
- Autopilot-full. It merges on the root's verdict. Landing ATF-7 deploys a public site, and the operator should see each screen before it ships, so Autopilot-stack fits.
- Phaser or Three.js. The PRD rules them out unless Canvas 2D blocks the work, and 192 diamonds do not.
- A schema library such as zod for save validation. One hand-written parser for one type is cheaper than a dependency.
- Separate once-per-week booleans on each district. They duplicate `weeklyActions` and must stay in sync with it. Deriving the rule from `weeklyActions` removes that state.
- Escape closing the week report. Closing the report advances the week and grants resources, so a stray key press would change the game. Escape closes every other overlay, per PRD section 7.2.
- Separate reducers for the UI and the CLI. One `step` function serves both, so a route file replays identically in the CLI, in Vitest, and in Playwright.

## Appendix C. Risks

- The home directory `/Users/yifanshi` is a git work tree, and `git rev-parse --show-toplevel` printed `/Users/yifanshi` at plan time. Arm the program fixes this with `git init` before any commit. Every owner checks `git rev-parse --show-toplevel` before its first commit.
- A wrong `base` in `vite.config.ts` gives a blank page on GitHub Pages. ATF-7 lane 1 serves the build under the subpath to catch it before the deploy.
- Copy can stigmatize a district without any test failing. ATF-4 adds the banned-term test and a copy-audit lane, and the operator reviews the copy at ATF-4's gate.
- ATF-4 and ATF-5 run at the same time on sibling branches. The file boundaries in **Spawn owners** keep their write sets disjoint. A conflict at the root's rebase means a boundary failed.
- A rebalance can silently break the reference route. The tick reads `config.ts` from trunk, and `src/tests/routes.test.ts` pins every route's final numbers, so a constant changes only together with its test.
- WebKit stands in for Safari in automation. ATF-6 lane 9 and ATF-7 lane 10 cover WebKit, and Appendix A leaves Safari to the operator.
- Publishing the repository publicly shares course work. The operator confirms the repository name and visibility before Arm the program creates it.
- Owners run as `poteto-agent`, which `task.agentModelOverrides` maps to the `slow` role in `~/.omp/agent/config.yml`. The root reads each owner's resolved model in its report, and an owner that stalls gets replaced at the tick.

## Appendix D. Links and reading list

- `docs/PRD.md` after Arm the program, which is `After_the_Flood_PRD.md` at plan time. Owners read sections 4 to 6, 8, 9, and 11 before editing.
- `~/pstack-scratch/after-the-flood/verify-numbers.mjs` and its output, the source of every expected number in ATF-1.
- ATF-1 gets the **how** skill (`skill://how`) on the `Command` and `Phase` model before code, and the **interrogate** skill (`skill://interrogate`) on `src/game/types.ts` before the PR opens. Every later PR consumes those types.
- ATF-4 gets the **interrogate** skill on its copy against PRD section 9.
- The root keeps a decision trail per the **show-me-your-work** skill (`skill://show-me-your-work`) at `~/pstack-scratch/after-the-flood/trail.md`, local and uncommitted.
