import { expect, test, type Page } from "@playwright/test";
import { createInitialState } from "../../src/game/initialState";
import { step } from "../../src/game/simulation";
import { SAVE_KEY } from "../../src/game/storage";
import type { Command, GameState } from "../../src/game/types";
import { play, readRoute } from "./play";
import { continueCampaign, skipTutorial, startCampaign } from "./start";

const SHOTS = "/tmp/atf-owner/atf-5";

const ROUTE = readRoute("reference");

const replay = (commands: readonly Command[]) => commands.reduce(step, createInitialState());

const reportDialog = (page: Page) => page.getByRole("dialog", { name: /Week \d+ report/ });
const undoButton = (page: Page) => page.getByRole("button", { name: "Undo Last Action" });
const playButton = (page: Page) => page.getByRole("button", { name: "Play", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue campaign" });
const stat = (page: Page, id: string) => page.locator(`[data-stat="${id}"] dd`);

async function playUntil(page: Page, count: number) {
	for (const command of ROUTE.slice(0, count)) await play(page, command);
}

const indexAfter = (predicate: (state: GameState) => boolean) => {
	const index = ROUTE.findIndex((_, i) => predicate(replay(ROUTE.slice(0, i + 1))));
	if (index < 0) throw new Error("the reference route never reaches this state");
	return index + 1;
};

const WEEK_3_ONE_ACTION: readonly Command[] = [
	...ROUTE.slice(0, indexAfter((s) => s.phase === "planning" && s.week === 3)),
	{ type: "act", kind: "coDesign", district: "harbor" },
];
const WEEK_2_REPORT = indexAfter((s) => s.phase === "report" && s.week === 2);

const gameState = (page: Page) => page.evaluate(() => window.__atf?.state);
const savedGame = (page: Page) => page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);

async function reloadWithSave(page: Page, save: string) {
	await page.evaluate(([key, value]) => localStorage.setItem(key, value), [SAVE_KEY, save] as const);
	await page.reload();
}

test.beforeEach(async ({ page }) => {
	await startCampaign(page, "/?debug=1");
});

test("reload in Week 3 after one action, then Continue campaign, resumes Week 3 with 1 AP and the same credits", async ({
	page,
}) => {
	for (const command of WEEK_3_ONE_ACTION) await play(page, command);
	const before = await gameState(page);
	expect(before).toEqual(replay(WEEK_3_ONE_ACTION));
	await page.reload();
	await expect(page.getByRole("button", { name: "New campaign" })).toBeVisible();
	await expect(playButton(page)).toHaveCount(0);
	await page.screenshot({ path: `${SHOTS}/title-continue.png`, fullPage: true });
	await continueCampaign(page);
	await expect(page.getByRole("dialog")).toHaveCount(0);
	await expect(page.getByRole("button", { name: "End Week", exact: true })).toBeFocused();
	await expect(stat(page, "week")).toHaveText("3 of 8");
	await expect(stat(page, "ap")).toHaveText("1 / 2");
	await expect(stat(page, "credits")).toHaveText(String(before?.credits));
	await expect(page.locator(".actions-remaining")).toHaveText("Actions remaining: 1");
	expect(await gameState(page)).toEqual(before);
	await page.screenshot({ path: `${SHOTS}/resume-planning.png`, fullPage: true });
});

test("New campaign asks first, cancel keeps the save, and confirm wipes the save and starts Week 1", async ({
	page,
}) => {
	for (const command of WEEK_3_ONE_ACTION) await play(page, command);
	const saved = await savedGame(page);
	await page.reload();
	const confirm = page.getByRole("dialog", { name: "Start a new campaign?" });
	await page.getByRole("button", { name: "New campaign" }).click();
	await expect(confirm).toBeVisible();
	await page.screenshot({ path: `${SHOTS}/new-campaign-confirm.png`, fullPage: true });
	await confirm.getByRole("button", { name: "Keep my campaign" }).click();
	await expect(confirm).toBeHidden();
	await expect(continueButton(page)).toBeVisible();
	expect(await savedGame(page)).toBe(saved);
	await page.getByRole("button", { name: "New campaign" }).click();
	await confirm.getByRole("button", { name: "New campaign" }).click();
	await skipTutorial(page);
	await expect(stat(page, "week")).toHaveText("1 of 8");
	await expect(stat(page, "credits")).toHaveText("90");
	expect(await gameState(page)).toEqual(createInitialState());
	expect(JSON.parse((await savedGame(page)) ?? "null")).toEqual(createInitialState());
	await page.reload();
	await expect(playButton(page)).toBeFocused();
	await expect(continueButton(page)).toHaveCount(0);
});

test("reload with the Week 2 report open restores the report, and Continue matches an unbroken run", async ({ page }) => {
	await playUntil(page, WEEK_2_REPORT);
	await page.reload();
	await continueCampaign(page);
	await expect(reportDialog(page)).toHaveAccessibleName("Week 2 report");
	await page.screenshot({ path: `${SHOTS}/resume-report.png`, fullPage: true });
	await play(page, { type: "continue" });
	expect(await gameState(page)).toEqual(replay([...ROUTE.slice(0, WEEK_2_REPORT), { type: "continue" }]));
});

test("reload on Results restores identical Results", async ({ page }) => {
	await playUntil(page, ROUTE.length);
	const results = page.getByRole("main");
	await expect(results.getByRole("heading", { level: 2 })).toHaveText("Equitable Recovery");
	const before = await results.innerText();
	await page.reload();
	await continueCampaign(page);
	await expect(results.getByRole("heading", { level: 2 })).toHaveText("Equitable Recovery");
	expect(await results.innerText()).toBe(before);
	expect(await gameState(page)).toEqual(replay(ROUTE));
	await page.screenshot({ path: `${SHOTS}/resume-results.png`, fullPage: true });
});

for (const { name, save, shot } of [
	{ name: "corrupt JSON", save: '{"broken"', shot: "corrupt-save" },
	{ name: "saveVersion 2", save: JSON.stringify({ ...createInitialState(), saveVersion: 2 }), shot: "unknown-version" },
]) {
	test(`a save with ${name} shows the load notice, and New game starts Week 1`, async ({ page }) => {
		const errors: Error[] = [];
		page.on("pageerror", (error) => errors.push(error));
		await reloadWithSave(page, save);
		const notice = page.getByRole("dialog", { name: "Save could not be loaded" });
		await expect(notice).toBeVisible();
		await expect(continueButton(page)).toHaveCount(0);
		await page.screenshot({ path: `${SHOTS}/${shot}.png`, fullPage: true });
		expect(await savedGame(page)).toBe(save);
		await notice.getByRole("button", { name: "New game" }).click();
		await expect(notice).toBeHidden();
		await skipTutorial(page);
		await expect(stat(page, "week")).toHaveText("1 of 8");
		expect(await gameState(page)).toEqual(createInitialState());
		await page.reload();
		await expect(playButton(page)).toBeFocused();
		await expect(notice).toBeHidden();
		expect(errors).toEqual([]);
	});
}

test("two actions then two undos restore the start of the week, and Undo shows why it is disabled", async ({ page }) => {
	await playUntil(page, 4);
	const start = await gameState(page);
	await play(page, { type: "act", kind: "repairWater", district: "harbor" });
	await play(page, { type: "act", kind: "coDesign", district: "market" });
	await play(page, { type: "undo" });
	await play(page, { type: "undo" });
	expect(await gameState(page)).toEqual(start);
	await expect(undoButton(page)).toHaveAttribute("aria-disabled", "true");
	await expect(undoButton(page)).toHaveAccessibleDescription("Nothing to undo this week.");
	await page.screenshot({ path: `${SHOTS}/undo-two.png`, fullPage: true });
});

test("Undo is disabled after End Week and Continue, and history keeps the closed week", async ({ page }) => {
	await playUntil(page, 4);
	const before = await gameState(page);
	await expect(undoButton(page)).toHaveAttribute("aria-disabled", "true");
	await undoButton(page).click({ force: true });
	expect(await gameState(page)).toEqual(before);
	expect(before?.history).toEqual(replay(ROUTE.slice(0, 4)).history);
	await expect(undoButton(page)).toHaveAccessibleDescription("Nothing to undo this week.");
	await page.screenshot({ path: `${SHOTS}/undo-boundary.png`, fullPage: true });
});

test("undo after a reload restores the start of the week", async ({ page }) => {
	await playUntil(page, 4);
	const start = await gameState(page);
	await play(page, { type: "act", kind: "repairWater", district: "harbor" });
	await page.reload();
	await continueCampaign(page);
	await play(page, { type: "undo" });
	expect(await gameState(page)).toEqual(start);
	await page.screenshot({ path: `${SHOTS}/undo-after-reload.png`, fullPage: true });
});

test("Reset Campaign asks first, cancel keeps the campaign, and confirm starts Week 1 for good", async ({ page }) => {
	for (const command of WEEK_3_ONE_ACTION) await play(page, command);
	const before = await gameState(page);
	const confirm = page.getByRole("dialog", { name: "Reset the campaign?" });
	await page.getByRole("button", { name: "Reset Campaign" }).click();
	await confirm.getByRole("button", { name: "Keep playing" }).click();
	await expect(confirm).toBeHidden();
	expect(await gameState(page)).toEqual(before);
	await page.getByRole("button", { name: "Reset Campaign" }).click();
	await confirm.getByRole("button", { name: "Reset Campaign" }).click();
	await expect(stat(page, "week")).toHaveText("1 of 8");
	await expect(stat(page, "credits")).toHaveText("90");
	await page.screenshot({ path: `${SHOTS}/reset-confirm.png`, fullPage: true });
	await page.reload();
	await expect(playButton(page)).toBeFocused();
	expect(JSON.parse((await savedGame(page)) ?? "null")).toEqual(createInitialState());
});

test("window.__atf.lastSaveMs reports the last save time and cannot be overwritten", async ({ page }) => {
	expect(await page.evaluate(() => window.__atf?.lastSaveMs)).toBeNull();
	await play(page, { type: "act", kind: "repairWater", district: "harbor" });
	const lastSaveMs = await page.evaluate(() => window.__atf?.lastSaveMs);
	expect(lastSaveMs).toEqual(expect.any(Number));
	const written = await page.evaluate(() => Reflect.set(window.__atf ?? {}, "lastSaveMs", -1));
	expect(written).toBe(false);
	expect(await page.evaluate(() => window.__atf?.lastSaveMs)).toBe(lastSaveMs);
});
