# AFTER THE FLOOD
## Product Requirements Document (PRD)

**Version:** 1.0 — implementation baseline  
**Date:** December 11, 2026  
**Product:** Single-player, browser-based educational strategy game  
**Status:** Ready for implementation (MVP scope locked)  
**Source of truth:** The previously approved *After the Flood* proposal; this document defines implementation details that the proposal left open.

> **Product promise:** Give players a small, thoughtful strategy experience in which managing a fictional cholera response requires balancing immediate treatment, durable water and sanitation systems, and equitable access across neighborhoods. The game is an educational simplification, not an epidemiological simulator or medical decision tool.

## 1. Executive summary

*After the Flood* is a 10–15-minute, desktop-first, turn-based game set in a fictional coastal town after a flood damages water infrastructure. The player acts as a coordinator who collaborates with residents and allocates finite public resources over **eight in-game weeks**. The world is a compact **isometric, 16 × 12 tile map** with three neighborhoods. Visual inspiration comes from *Project Zomboid*; systems inspiration comes from *Civilization*. Do not copy those games' artwork, UI, code, names, or assets.

The player has **two actions per week**, a constrained municipal budget, and a finite stock of emergency supply kits. Six intervention types affect safe-water access, sanitation, local treatment access, and collaboration. A transparent, deterministic *fictional* model estimates new cholera cases each week. The ending evaluates both the town-wide trend and whether underserved neighborhoods were left behind.

**Build target:** One complete, polished browser prototype with tutorial, playable campaign, results/reflection screen, sources/ethics screen, deployed public URL, open-source repository, and shareable gameplay recording. The separate course abstract (approximately 500 words, per assignment) is a companion deliverable, not a menu screen.

### 1.1 Why this matters

- **Structural violence:** Initial differences in water systems, health facilities, and exposure explain unequal vulnerability; neighborhoods are not assigned different biological susceptibility or blamed for illness (Farmer 2004).
- **Community-centered public health:** Residents contribute knowledge and priorities; one-way, stigmatizing interventions are not depicted as best practice (Nations and Monte 1996; WHO 2026b).
- **Public-health accuracy at the conceptual level:** Water and sanitation improve prevention; ORS/treatment capacity improve care *after infection* rather than magically preventing cases (WHO 2026a).

## 2. Goals, non-goals, audience

### 2.1 Player and learning outcomes

**Audience:** ANTH265 classmates/instructor, interested general audiences, and casual strategy-game players without a public-health background. Target a play session of **10–15 minutes** with readable explanations.

At the end of one playthrough, the player should be able to:

1. Explain how a neighborhood's water and sanitation infrastructure changes its vulnerability.
2. Distinguish immediate relief from investments that improve health over multiple weeks.
3. Explain why improving an overall town statistic can still leave a substantial equity gap.
4. Recognize resident participation as part of effective, respectful planning.

### 2.2 Product goals / measurable acceptance

- A first-time player can start within two clicks, select a neighborhood, take an action, and finish eight weeks without external instruction.
- Every change to a metric has an accessible explanation in the action tooltip or weekly report.
- A complete run lasts approximately 10–15 minutes and cannot soft-lock.
- The game runs offline after page load; no accounts, API keys, personal data, or backend required.
- All academic sources and the fictional model disclaimer are visible in-game.

### 2.3 Out of scope for the MVP

No multiplayer, combat, NPC pathfinding, real geography, procedural map generation, realistic epidemiological prediction, vaccine allocation, political-party mechanics, branching campaign, crafting, inventory survival, advanced weather, mobile-first control scheme, or monetization. There is **no character movement**: selection and actions happen through the map and side panel.

## 3. Core player experience

### 3.1 Primary loop

1. **Inspect:** Read the week's town status, compare the three neighborhoods, and select a tile/neighborhood.
2. **Decide:** Spend up to two action points (AP) on interventions. The action panel shows costs, expected effects, and whether they are temporary or permanent.
3. **Resolve:** Choose **End Week**. The game calculates estimated new cases, treatment coverage, water equity, and relevant events.
4. **Reflect:** A summary shows what improved, what remained unequal, and a contextual educational line.
5. **Continue:** Receive the next week's funding/supplies, repeat through Week 8, then view an outcome and reflection.

### 3.2 Key screens

| Screen | Required UI | Behavior |
|---|---|---|
| Title / start | Title, one-sentence premise, Play, How to Play, Sources | Start initializes a new campaign. |
| Tutorial overlay | 3–4 concise steps and a dismiss option | Explains selecting a district, AP, temporary/permanent actions, and End Week. |
| Main game | Isometric map, top status bar, left/right neighborhood panel, six action buttons, event log, End Week | All primary interaction; keyboard-accessible equivalents to map clicks. |
| Week report | New cases by neighborhood, treated vs. untreated, water gap, intervention recap, Continue | Appears once per week; no new actions until closed. |
| Final results | Ending tier, five measures, district comparison, 2 reflection questions, Replay, Sources | Always shown after Week 8; do not frame affected residents as a punishment. |
| Sources / ethics | Chicago-style bibliography, disclaimer, acknowledgments, license | Accessible on title screen, pause/help, and final results. |

**HUD layout (desktop):** Top: Week / Credits / Supply Kits / AP / Collaboration. Center: large isometric town. Right: selected neighborhood stats and action cards. Bottom-left: latest week/event report. Bottom-right: End Week. At narrower widths, the side panel can stack below the map; no horizontal overflow at 1024 px.

## 4. World and starting state

### 4.1 Fixed map

- Map dimensions: **16 columns × 12 rows** (192 diamond tiles).
- Tile graphic: **48 × 24 px isometric diamond** at base zoom, with houses, roads, shoreline, a clinic marker, a pump/water node, and sanitation marker. Use original programmatic shapes or properly licensed assets.
- Three selectable districts defined by column bands: **Harbor** = columns 0–5; **Market** = columns 6–10; **Ridge** = columns 11–15. These are fictional, not representations of real ethnic or national groups.
- Every tile belongs to exactly one district. Clicking a tile selects its district; an outline and panel update. Hover shows the tile/neighborhood name.
- Decorative sites: Harbor pump at (2,8), Market pump at (8,8), Ridge pump at (13,7). Landmark icons and roads communicate changes, but actions target **the entire selected neighborhood**, not individual tiles.

### 4.2 Data at campaign start

| Neighborhood | Population | Permanent safe water | Sanitation | Weekly care capacity | Exposure multiplier |
|---|---:|---:|---:|---:|---:|
| Harbor (flood-prone) | 180 | 20% | 25% | 0 | 1.25 |
| Market (central) | 240 | 55% | 45% | 2 | 1.05 |
| Ridge (higher elevation) | 180 | 85% | 75% | 3 | 0.90 |

The **exposure multiplier is an environmental/infrastructure abstraction**, not a statement about residents' behaviors or identity. The original imbalance is the game's starting illustration of structural inequality.

**Global initial state:** Week 1 of 8; 90 credits; 10 supply kits (max 15); 2 AP; collaboration index 45/100; cumulative untreated cases = 0. The collaboration index describes the response team's relationship-building, **not the moral worth, intelligence, or compliance of residents**.

**Week-to-week grant:** After resolving Weeks 1–7, add **16 credits** and **3 supply kits** (kits capped at 15), refresh AP to 2, and advance the week. No grant after Week 8.

## 5. Actions and resource economy

All interventions cost **1 AP** and target the selected neighborhood. Apply costs/effects immediately upon confirmation. Buttons must show unavailable reasons (insufficient credits/kits, already built, cap reached, etc.). All percentages clamp to [0,100]. Credits/kits/AP may never go negative. The default build has **no random events**.

| Intervention | Cost | Gameplay effect / restriction |
|---|---|---|
| Repair water system | 35 credits | +30 percentage points permanent safe-water coverage. Can repeat until 100%. A pending co-design bonus adds +5 more points. |
| Improve sanitation | 24 credits | +25 percentage points permanent sanitation coverage. Can repeat until 100%. A pending co-design bonus adds +5 more points. |
| Establish treatment point | 28 credits | +6 weekly treatment capacity in that district, permanently. Maximum one new point per district. Represents access to rehydration/referral, not prevention. |
| Emergency safe-water delivery | 12 credits + 3 kits | +25 percentage points **temporary** safe-water coverage for the current week's calculation. Once per district per week; expires after resolution. |
| Distribute oral rehydration supplies | 7 credits + 4 kits | +6 **temporary** weekly treatment capacity for the selected district. Once per district per week; expires after resolution. Does **not** reduce new infections. |
| Co-design with residents | 8 credits | +10 collaboration, max 100; sets a one-use +5 percentage point bonus to the next permanent water or sanitation intervention in this district. Once per district per campaign. |

**Co-design interpretation:** The bonus symbolizes gaining neighborhood knowledge about where infrastructure will actually work. Text must say that residents are collaborators with expertise, not that the player is purchasing their trust. The buff persists until a qualifying permanent action uses it.

**Trade-off intent:** Emergency deliveries and ORS help now but must be repeated. Permanent WASH improvements cost more up front. Treatment points reduce unmet care needs without directly reducing incidence. Spending only on the wealthier district may improve totals but worsen the water-access gap.

## 6. Deterministic simulation (authoritative MVP rules)

### 6.1 Weekly case estimate

For each neighborhood `d`, after actions have been applied and **before** temporary effects expire:

```text
effectiveWater_d = clamp(permanentWater_d + temporaryWater_d, 0, 100)
preventionFactor_d = (1 - 0.70 * effectiveWater_d / 100)
                   * (1 - 0.25 * sanitation_d / 100)
newCases_d = round(population_d * 0.045
                   * preventionFactor_d * exposureMultiplier_d)
careCapacity_d = baseCareCapacity_d + newTreatmentCapacity_d
               + temporaryORSCapacity_d
treated_d = min(newCases_d, careCapacity_d)
untreated_d = max(0, newCases_d - treated_d)
```

- `round` means JavaScript `Math.round` on nonnegative values.
- A new treatment point adds 6 to `newTreatmentCapacity`; it does **not** change `newCases`.
- `0.045`, multipliers and all conversion rates are **invented tuning constants for gameplay**, not validated incidence or transmission coefficients. Label all case numbers **"fictional estimates"**.
- Each week is computed from current infrastructure; there is no person-to-person transmission, mortality, or compartmental epidemic model in this MVP.
- If sanitation, water, or facilities are improved, display the projected newCases/untreated before ending the week, so causality is understandable.

**Initial acceptance-test estimate:** With initial state, Harbor = 8 new cases / 8 untreated; Market = 6 / 4; Ridge = 2 / 0. Town = **16 new cases / 12 untreated**. Use automated tests to lock this behavior.

### 6.2 Equity and end-of-week calculations

```text
permanentTownWaterPercent = round(sum(population_d * permanentWater_d)
                                  / sum(population_d))
waterGapPercentagePoints = max(permanentWater_d) - min(permanentWater_d)
townNewCases = sum(newCases_d)
townUntreated = sum(untreated_d)
cumulativeUntreated += townUntreated
```

Weekly reporting may additionally show *effective* (temporary) water coverage, but the final **resilience/equity evaluation uses permanent water coverage**. Distinguish *percentage* from *percentage-point gap* in all labels.

### 6.3 Ordering and state transitions

1. Player selects and executes up to 2 actions; costs/effects apply as described.
2. `End Week` calculates per-district and town statistics; stores an immutable `WeekReport` and increments cumulative untreated.
3. Show week report with headline, neighborhood table, action recap, and one educational note.
4. On Continue: if Week 8, calculate ending. Otherwise clear temporary buffs and once-per-week action flags, grant funds/kits, reset AP, increment week.
5. A saved game resumes at precisely the same phase; never grant resources twice if report is reopened.

**Undo:** Provide **Undo Last Action** during the active week by restoring a previous game-state snapshot. It cannot cross End Week or change a finalized report. **Reset Campaign** asks for confirmation.

### 6.4 Endings (after Week 8 only)

Evaluate **five transparent final targets**:

1. Permanent population-weighted safe-water access **≥ 75%**.
2. Water inequality gap **≤ 20 percentage points**.
3. Final week's fictional new cases **≤ 11**.
4. Final week's untreated cases **≤ 3**.
5. Collaboration index **≥ 55**.

All 5 met → **Equitable Recovery**. Exactly 3–4 met → **Partial Stabilization**. 0–2 met → **Unfinished Recovery**. Always display a constructive explanation, numbers by neighborhood, and two reflection questions. The player may replay; there is no mid-game instant loss and no score based on deaths.

**Reference solvable route (balance sanity check):** Week 1: repair Harbor water and build Harbor treatment point. Week 2: repair Harbor water again and co-design with Market. Weeks 3–4: save credits. Week 5: repair Market water, consuming its co-design bonus. With no further changes, Week 8 should finish at approximately **86% permanent water coverage, a 10-point water gap, 10 fictional new cases, 2 untreated cases, and collaboration 55**—meeting all five targets. This is a test route, not the only intended strategy.

### 6.5 Narrative beats (text, no extra simulation complexity)

- **Opening:** "A storm has damaged the town's water systems. Different neighborhoods entered the flood with different levels of protection. You have eight weeks and limited resources."
- **After Week 2:** "Short-term supplies are vital, but repeated deliveries cannot replace reliable infrastructure."
- **After Week 4:** "Neighborhood representatives ask to be involved in where repairs and treatment points are placed."
- **After Week 6:** "Town-wide averages can hide who is still without clean water. Check the neighborhood comparison."
- **Results:** Acknowledge health, service access, and participation rather than labeling communities winners/losers.

## 7. UI and interaction specification

### 7.1 Visual direction

- Low-resolution-inspired **original isometric pixel art**, with legible modern dashboard typography; warm coastal earth colors and high-contrast status indicators.
- No gore, disease caricatures, stereotyped clothing, national flags, or real-world minority settlements.
- Blue water icons/pipes and neutral clinic/cross symbols; treat infrastructure status visually without assigning moral-value colors to neighborhoods.
- Animated water sparkle, small intervention/building highlights, and camera pan/zoom are optional polish. Core usability takes priority over animations.

### 7.2 Required interaction and feedback

- Mouse hover highlights a tile; click selects district. Keyboard users can choose Harbor/Market/Ridge from a tabbed district list.
- Selecting a district displays population, permanent/effective water, sanitation, weekly care capacity, projected cases, and a short context sentence.
- Each action button shows precise costs, permanent vs. temporary effect, and expected change. Buttons disabled with readable reason; never silently fail.
- Before End Week, show **"Actions remaining: N"** and a confirmation only if AP remain. Projected outcomes are labeled estimates.
- Week report includes delta from prior week and a small 3-neighborhood comparison, not only a town-wide average.
- Provide a persistent **How the model works** link next to case estimates. No medical advice presented as gameplay instruction.
- Tutorial can be reopened; ESC closes overlays; buttons have visible focus rings; actions are operable without drag-and-drop.

### 7.3 Accessibility and browser support

- Usable at **1280 × 720** viewport, without clipped actions; at **1024 × 768**, scrolling/stacking is acceptable, horizontal overflow is not.
- WCAG-inspired: semantic buttons and headings, accessible labels, text alternatives for icons, visible focus, color not the sole signal, contrast target ≥ 4.5:1 for body text, and reduce-motion setting respected.
- Core interaction works with keyboard through district tabs; browser zoom at 200% still permits completing a turn.
- Target current Chrome, Firefox, Safari desktop. No audio dependency; optional sound toggle defaults off if sound is later added.

## 8. Engineering specification

### 8.1 Recommended stack

- **Vite + React + TypeScript** for a static web application and HUD.
- **HTML Canvas 2D**, rendered inside a React `GameMap` component, for a compact original isometric world; do not add Phaser/Three.js unless the simple canvas becomes a blocker.
- **Pure TypeScript simulation module**: functions take immutable state and return new state/results. No rules inside React components.
- **Vitest** for deterministic unit tests; optional Playwright for a smoke path.
- **localStorage** save, versioned (`after-the-flood-save-v1`), with validation and safe fallback to new game. No telemetry or server required.
- **GitHub Pages** or **itch.io HTML5** hosting; source under MIT license and original/approved assets credited separately.

### 8.2 Suggested folder structure

```text
src/
  app/App.tsx
  components/{GameMap,TopBar,DistrictPanel,ActionCard,WeekReport,HelpModal,Results}.tsx
  game/{types,config,initialState,actions,simulation,scoring,narrative,storage}.ts
  graphics/{drawMap,isometric,assets}.ts
  styles/{tokens,app}.css
  tests/{simulation,actions,scoring,storage}.test.ts
public/assets/
README.md
LICENSE
```

**Data models (minimum):**

```text
District = { id, name, population, permanentWater, sanitation,
             baseCareCapacity, newTreatmentCapacity, exposureMultiplier,
             temporaryWater, temporaryORSCapacity, treatmentPointBuilt,
             coDesignDone, coDesignBonusPending }
GameState = { phase, week, credits, supplyKits, actionPoints,
              collaboration, districts, weeklyActions, history,
              cumulativeUntreated, undoStack, saveVersion }
WeekReport = { week, districtResults, townNewCases, townUntreated,
               permanentTownWaterPercent, waterGapPoints, actionsTaken,
               narrativeId }
```

**Action API:** `canApplyAction(state, action): {allowed, reason}` and `applyAction(state, action): GameState` are the sole mutations for player choices. `resolveWeek(state)` computes a report without UI side effects. `continueFromReport(state)` advances exactly once. `evaluateEnding(state)` returns targets and an ending tier. Make all functions pure and replayable.

### 8.3 Map projection / selection

Use `tileWidth=48`, `tileHeight=24` and an origin at the top center of the canvas:

```text
screenX = originX + (column - row) * tileWidth / 2
screenY = originY + (column + row) * tileHeight / 2
```

Render tiles back-to-front by `(row + column)`; draw roads, buildings and overlays after their base diamonds. Convert pointer coordinates to candidate tiles using the inverse transform and a diamond hit test. Clicks outside bounds do nothing. Canvas responds to size changes with device-pixel-ratio-aware drawing to avoid blurry lines.

### 8.4 State, save and errors

- Persist after action, after report generation, and after continuation; restore phase correctly.
- Ensure loading an unknown schema or corrupt JSON shows "Save could not be loaded" and offers a fresh game; never crash.
- Never require internet after game assets have loaded. No external runtime APIs.
- Display credits/supplies spent in the action log, make action changes immediately visible, and preserve the finalized weekly history.
- Optional developer-only `?debug=1` panel can show raw district state; hide it in normal classroom presentation.

## 9. Content, ethics, sources and release

**In-game note (show on tutorial and Sources):** "This fictional game simplifies cholera prevention and care for educational purposes. Its numbers and rules are not real-world predictions, medical advice, or a representation of any specific community."

**Ethical content requirements:** Residents are decision-makers and experts; do not equate poverty with irresponsibility, hygiene with moral virtue, or health crises with inherent traits of cultures. Avoid describing one neighborhood as 'bad' or 'dirty.' Effects of structural inequality should be shown through systems and public investment. Use non-stigmatizing language in every modal, event, and ending. All third-party imagery/font/audio must be licensed for public redistribution, attributed as required, and documented in README.

**Academic grounding:**

- **Farmer 2004:** Structural violence informs the starting water/service inequity and the equity-based ending.
- **Nations and Monte 1996** (assigned course reading): Misguided top-down cholera campaigns motivate co-design and respectful local participation.
- **WHO 2026a:** WASH affects prevention; ORS and care access affect treatment; both are represented separately.
- **WHO 2026b:** Community participation informs dialogue and intervention placement.

**Required release package:** Public playable URL; source repository with README and setup/run/build/deploy instructions; license/asset attribution; in-game references and disclaimer; ~60–90-second captioned gameplay video demonstrating a decision trade-off; final academic project abstract (around 500 words, per course assignment) with references. Do not claim the game is open source unless the repo and asset rights actually permit sharing.

## 10. Implementation milestones and priorities

| Order | Scope | Exit / acceptance gate |
|---|---|---|
| P0 — Foundation | Vite/React scaffold, typed config/state, Canvas map and neighborhood selection | Three distinct clickable districts render; tests establish correct initial state. |
| P0 — Core simulation | Six actions, AP/economy, pure rules, case/care/equity calculations | Initial baseline test passes; budget and action guards pass. |
| P0 — Full campaign | End Week, weekly summaries, 8-week progression, ending logic | A full run completes without dead ends, repeated grants, or negative resources. |
| P0 — Educational layer | Tutorial, narrative beats, model disclaimer, sources, reflection | Each key intervention has correct explanatory text; residents are respectfully portrayed. |
| P1 — Finish | Undo, save/load, keyboard controls, responsive UI, visuals | Full desktop QA matrix passes; no major accessibility blocker. |
| P1 — Publish | Production build, deploy, video, README, attribution, abstract | A clean incognito browser opens the public playable URL; playable from start to ending. |
| P2 — Optional | Camera animations, extra sound, alternate scenario, richer buildings | Only after all P0/P1 gates are complete. |

**Scope protection:** If delivery time becomes tight, keep all six core actions, the three districts, eight-week loop, the report, final reflection, and citations. Cut animation, camera movement, audio, extra events, and decorative tile variety first. Do **not** cut neighborhood inequity or collaboration: those are the central anthropology claims.

## 11. Test plan / definition of done

### 11.1 Automated acceptance tests

1. New state has Week=1, AP=2, credits=90, kits=10, collaboration=45, and 3 districts with correct populations.
2. Baseline week produces 8/6/2 new cases and 8/4/0 untreated cases by Harbor/Market/Ridge.
3. Repair Harbor water once changes permanent water 20→50, credits 90→55, AP 2→1; no percentage exceeds 100.
4. Distribution of ORS changes **untreated**, but not **new cases**, given other state fixed.
5. A treatment point changes recurring capacity, not new-case estimates, and cannot be established twice in one district.
6. Co-design can be used only once per district, adds 10 collaboration, and a subsequent permanent WASH action consumes exactly one +5 bonus.
7. Temporary water/ORS actions apply to current week only and disappear before the next week's actions.
8. A disabled action cannot mutate state; no negative credits, kits, or AP; no actions after End Week report is generated.
9. Advancing from a week report grants exactly +16 credits and +3 kits (capped 15), advances exactly once, and resets AP to 2.
10. Week 8 always routes to results; all five outcome thresholds are tested on boundaries.
11. Undo restores previous within-week state; never erases a finalized weekly report.
12. Save/reload works in active-week, report, and final phases; invalid saves recover safely.

### 11.2 Manual playtest checklist

- A novice completes a run without being told the controls. No dead or missing buttons.
- Selecting every neighborhood by mouse and keyboard works; projected numbers match reports.
- At least one successful **Equitable Recovery** path exists with the starting budget and rules; verify with a scripted or manual playthrough before release.
- Deliberately ignoring Harbor illustrates a visible equity problem; commentary remains non-stigmatizing.
- Test 1280×720 and 1024×768 on Chrome/Firefox/Safari; verify text contrast and 200% zoom.
- All citations/links work; source and disclaimer screens are reachable on first and last screens.
- Build output loads from GitHub Pages/itch.io without broken asset paths or server dependencies.

### 11.3 Release definition of done

**Done** means a deployed public game—not just source code or a visual mockup—with a functioning eight-week run, all six actions, three neighborhoods, correctly differentiated prevention versus treatment rules, transparent equity measurement, a sources/disclaimer screen, tested win tiers, and the required shareable course materials.

## 12. References (Chicago author–date)

Farmer, Paul. 2004. “An Anthropology of Structural Violence.” *Current Anthropology* 45 (3): 305–25. https://doi.org/10.1086/382250.

Nations, Marilyn K., and Cristina M. G. Monte. 1996. “‘I’m Not Dog, No!’: Cries of Resistance against Cholera Control Campaigns.” *Social Science & Medicine* 43 (6): 1007–24. https://doi.org/10.1016/0277-9536(96)00083-4.

World Health Organization. 2026a. “Cholera.” September 29, 2026. https://www.who.int/news-room/fact-sheets/detail/cholera.

World Health Organization. 2026b. *Risk Communication and Community Engagement Readiness and Response Toolkit: Cholera*. Geneva: World Health Organization. https://www.who.int/publications/i/item/9789240122062.

### Implementation handoff checklist

- Implement `game/config.ts`, `actions.ts`, and `simulation.ts` first; lock the numerical rules with tests before designing UI.
- Build the canvas map with three selectable neighborhoods and link the district selection to the React action panel.
- Add eight-week progression, accurate reports, all ending tiers, and saved game phase handling; a static mockup does not satisfy the PRD.
- Verify the reference solvable route in Section 6.4, then playtest at least one contrasting strategy.
- Finish with accessible controls, tutorial, respectful copy, sources, original visuals, and a public deployment.
- Supply `README.md` with `npm install`, `npm run dev`, `npm run test`, and `npm run build` instructions, plus an explicit list of implemented versus deferred features.

---
**Decision rule for implementation:** When anything here conflicts with an illustrative mockup, follow the explicit rules and acceptance tests in Sections 4–6 and 11. Numbers can be rebalanced *only after* a tested complete playthrough, with the configuration and tests updated together.
