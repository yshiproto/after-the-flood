import { expect, test, type Page } from "@playwright/test";
import { REFLECTION_QUESTIONS, TIER_EXPLANATIONS, TITLE_PREMISE, TUTORIAL_STEPS } from "../../src/content/copy";
import { DISCLAIMER, REFERENCES } from "../../src/content/sources";
import { createInitialState } from "../../src/game/initialState";
import { ACTION_NOTES, BEATS, OPENING, unspentCreditsNote, weekNotes } from "../../src/game/narrative";
import { evaluateEnding } from "../../src/game/scoring";
import { step } from "../../src/game/simulation";
import { play, readRoute } from "./play";
import { startCampaign } from "./start";

const DO_NOTHING = readRoute("do-nothing").reduce(step, createInitialState());

// Under parallel load, Firefox played the eight weeks to Results and opened Sources in 10.0 to 23.6 s against the 30 s default.
const RESULTS_TEST_TIMEOUT_MS = 60_000;

const report = (page: Page) => page.getByRole("dialog", { name: /Week \d+ report/ });

async function endWeekWithoutActions(page: Page) {
	await page.getByRole("button", { name: "End Week", exact: true }).click();
	await page.getByRole("dialog", { name: /End Week \d+\?/ }).getByRole("button", { name: "End Week" }).click();
	await expect(report(page)).toBeVisible();
}

async function expectSourcesScreen(page: Page) {
	const sources = page.getByRole("dialog", { name: "Sources and credits" });
	await expect(sources).toBeVisible();
	await expect(sources.getByRole("listitem")).toHaveCount(REFERENCES.length);
	for (const reference of REFERENCES) {
		await expect(sources.getByRole("link", { name: reference.url })).toHaveAttribute("href", reference.url);
	}
	await expect(sources.getByText(DISCLAIMER)).toBeVisible();
	await expect(sources.getByRole("heading", { name: "Acknowledgments" })).toBeVisible();
	await expect(sources.getByText("MIT License")).toBeVisible();
	return sources;
}

test("the title screen offers Play, How to Play, and Sources, and Play then Skip reaches planning", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByRole("heading", { level: 1, name: "After the Flood" })).toBeVisible();
	await expect(page.getByText(TITLE_PREMISE)).toBeVisible();
	await expect(page.getByRole("button", { name: "How to Play" })).toBeVisible();
	await expect(page.getByRole("button", { name: "Sources" })).toBeVisible();
	await startCampaign(page);
	await expect(page.getByText(OPENING)).toBeVisible();
	await expect(page.locator("[data-stat=week] dd")).toHaveText("1 of 8");
});

test("the tutorial covers four steps with the disclaimer, closes on Escape, and Help reopens it", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Play", exact: true }).click();
	for (const [index, step] of TUTORIAL_STEPS.entries()) {
		const tutorial = page.getByRole("dialog", { name: step.title });
		await expect(tutorial.getByText(`step ${index + 1} of ${TUTORIAL_STEPS.length}`)).toBeVisible();
		await expect(tutorial.getByText(DISCLAIMER)).toBeVisible();
		if (index < TUTORIAL_STEPS.length - 1) await tutorial.getByRole("button", { name: "Next" }).click();
	}
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toHaveCount(0);
	await expect(page.getByRole("button", { name: "Help" })).toBeFocused();

	await page.getByRole("button", { name: "Help" }).click();
	await page.getByRole("button", { name: "Show the tutorial" }).click();
	await expect(page.getByRole("dialog", { name: TUTORIAL_STEPS[0]?.title })).toBeVisible();
	await expect(page.getByRole("dialog", { name: "Help" })).toHaveCount(0);
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toHaveCount(0);
	await expect(page.getByRole("button", { name: "Help" })).toBeFocused();
});

test("tutorial Back to the first step keeps keyboard focus on Next", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await page.getByRole("button", { name: "Next" }).click();
	const back = page.getByRole("button", { name: "Back" });
	await back.focus();
	await page.keyboard.press("Enter");
	await expect(page.getByRole("dialog", { name: TUTORIAL_STEPS[0]?.title })).toBeVisible();
	await expect(back).toHaveCount(0);
	await expect(page.getByRole("button", { name: "Next" })).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page.getByRole("dialog", { name: TUTORIAL_STEPS[1]?.title })).toBeVisible();
});

test("the week report ignores Escape, explains a quiet first week, and pairs the Week 2 beat with the action note", async ({
	page,
}) => {
	const firstWeek = DO_NOTHING.history[0];
	if (!firstWeek) throw new Error("The do-nothing route resolved no week");
	await startCampaign(page);
	await endWeekWithoutActions(page);
	for (const note of weekNotes(firstWeek)) await expect(report(page).getByText(note)).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(report(page)).toBeVisible();
	await expect(report(page).getByRole("button", { name: "Continue" })).toBeFocused();
	await report(page).getByRole("button", { name: "Continue" }).click();

	await play(page, { type: "act", kind: "repairWater", district: "harbor" });
	await play(page, { type: "endWeek" });
	await expect(report(page).getByText(BEATS[2] ?? "")).toBeVisible();
	await expect(report(page).getByText(ACTION_NOTES.repairWater)).toBeVisible();
});

test("How the model works opens from the district panel, calls the constants invented, and returns focus", async ({
	page,
}) => {
	await startCampaign(page);
	const link = page.getByRole("tabpanel").getByRole("button", { name: "How the model works" });
	await link.click();
	const explainer = page.getByRole("dialog", { name: "How the model works" });
	await expect(explainer.getByText(/weekly rate of 4\.5%/)).toBeVisible();
	await expect(explainer.getByText(/invented for gameplay/)).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(explainer).toBeHidden();
	await expect(link).toBeFocused();
});

test("Sources opens from the title and Escape returns focus to the title button", async ({ page }) => {
	await page.goto("/");
	const titleSources = page.getByRole("button", { name: "Sources" });
	await titleSources.click();
	await expectSourcesScreen(page);
	await page.keyboard.press("Escape");
	await expect(titleSources).toBeFocused();
});

test("Sources opens the same screen from Help and Escape returns focus to Sources and credits", async ({ page }) => {
	await startCampaign(page);
	await page.getByRole("button", { name: "Help" }).click();
	const helpSources = page.getByRole("button", { name: "Sources and credits" });
	await helpSources.click();
	await expectSourcesScreen(page);
	await page.keyboard.press("Escape");
	await expect(helpSources).toBeFocused();
});

test("Sources opens the same screen from Results and Back returns focus to the Results button", async ({ page }) => {
	test.setTimeout(RESULTS_TEST_TIMEOUT_MS);
	await startCampaign(page);
	for (let week = 1; week <= 8; week += 1) {
		await endWeekWithoutActions(page);
		await report(page).getByRole("button", { name: "Continue" }).click();
	}
	const results = page.getByRole("main");
	await expect(results.getByText(TIER_EXPLANATIONS.unfinishedRecovery)).toBeVisible();
	const unspent = unspentCreditsNote(evaluateEnding(DO_NOTHING).tier, DO_NOTHING.credits);
	expect(unspent).toMatch(/202 credits unspent/);
	await expect(results.getByText(unspent ?? "")).toBeVisible();
	for (const question of REFLECTION_QUESTIONS) await expect(results.getByText(question)).toBeVisible();
	const resultsSources = results.getByRole("button", { name: "Sources" });
	await resultsSources.click();
	const sources = await expectSourcesScreen(page);
	await sources.getByRole("button", { name: "Back" }).click();
	await expect(resultsSources).toBeFocused();
});
