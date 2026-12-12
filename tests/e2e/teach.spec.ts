import { expect, test, type Page } from "@playwright/test";
import { REFLECTION_QUESTIONS, TIER_EXPLANATIONS, TITLE_PREMISE, TUTORIAL_STEPS } from "../../src/content/copy";
import { DISCLAIMER, REFERENCES } from "../../src/content/sources";
import { BEATS, OPENING, QUIET_WEEK_NOTE } from "../../src/game/narrative";
import { startCampaign } from "./start";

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
	const showTutorial = page.getByRole("button", { name: "Show the tutorial" });
	await showTutorial.click();
	await expect(page.getByRole("dialog", { name: TUTORIAL_STEPS[0]?.title })).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(showTutorial).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toHaveCount(0);
	await expect(page.getByRole("button", { name: "Help" })).toBeFocused();
});

test("the week report ignores Escape and shows the Week 2 beat", async ({ page }) => {
	await startCampaign(page);
	await endWeekWithoutActions(page);
	await expect(report(page).getByText(QUIET_WEEK_NOTE)).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(report(page)).toBeVisible();
	await expect(report(page).getByRole("button", { name: "Continue" })).toBeFocused();
	await report(page).getByRole("button", { name: "Continue" }).click();

	await endWeekWithoutActions(page);
	await expect(report(page).getByText(BEATS[2] ?? "")).toBeVisible();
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

test("Sources opens the same screen from the title, Help, and Results", async ({ page }) => {
	await page.goto("/");
	const titleSources = page.getByRole("button", { name: "Sources" });
	await titleSources.click();
	await expectSourcesScreen(page);
	await page.keyboard.press("Escape");
	await expect(titleSources).toBeFocused();

	await startCampaign(page);
	await page.getByRole("button", { name: "Help" }).click();
	const helpSources = page.getByRole("button", { name: "Sources and credits" });
	await helpSources.click();
	await expectSourcesScreen(page);
	await page.keyboard.press("Escape");
	await expect(helpSources).toBeFocused();
	await page.keyboard.press("Escape");

	for (let week = 1; week <= 8; week += 1) {
		await endWeekWithoutActions(page);
		await report(page).getByRole("button", { name: "Continue" }).click();
	}
	const results = page.getByRole("main");
	await expect(results.getByText(TIER_EXPLANATIONS.unfinishedRecovery)).toBeVisible();
	for (const question of REFLECTION_QUESTIONS) await expect(results.getByText(question)).toBeVisible();
	const resultsSources = results.getByRole("button", { name: "Sources" });
	await resultsSources.click();
	const sources = await expectSourcesScreen(page);
	await sources.getByRole("button", { name: "Back" }).click();
	await expect(resultsSources).toBeFocused();
});
