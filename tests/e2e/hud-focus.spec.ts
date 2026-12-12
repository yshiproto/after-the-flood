import { expect, test } from "@playwright/test";
import { play, readRoute } from "./play";
import { startCampaign } from "./start";

const REFERENCE = readRoute("reference");
const WEEK_ONE = REFERENCE.slice(0, REFERENCE.findIndex((command) => command.type === "continue") + 1);

test("a disabled card shows cost, durability, and reason with no effects or projection", async ({ page }) => {
	await startCampaign(page);
	for (const command of WEEK_ONE) await play(page, command);
	await page.getByRole("tab", { name: "Harbor" }).click();

	const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Establish treatment point" }) });
	await expect(card.getByRole("button", { name: "Establish treatment point in Harbor" })).toHaveAttribute(
		"aria-disabled",
		"true",
	);
	await expect(card.locator(".action-cost")).toHaveText(/credits/);
	await expect(card.getByText("Permanent", { exact: true })).toBeVisible();
	await expect(card.locator(".action-reason")).not.toBeEmpty();
	await expect(card.getByText(/weekly care capacity/)).toHaveCount(0);
	await expect(card.getByText(/this week:/)).toHaveCount(0);
});

test("End Week confirm focuses Keep planning, the report traps Tab, and Continue returns focus to End Week", async ({
	page,
}) => {
	await startCampaign(page);
	const endWeek = page.getByRole("button", { name: "End Week", exact: true });
	await endWeek.click();
	const confirm = page.getByRole("dialog", { name: "End Week 1?" });
	await expect(confirm.getByRole("button", { name: "Keep planning" })).toBeFocused();
	await confirm.getByRole("button", { name: "End Week" }).click();

	const report = page.getByRole("dialog", { name: "Week 1 report" });
	const continueButton = report.getByRole("button", { name: "Continue" });
	await expect(continueButton).toBeFocused();
	for (const key of ["Tab", "Tab", "Shift+Tab", "Tab"]) {
		await page.keyboard.press(key);
		await expect(continueButton).toBeFocused();
	}

	await page.keyboard.press("Enter");
	await expect(report).toBeHidden();
	await expect(endWeek).toBeFocused();
});

test("Replay scrolls to the top and focuses End Week", async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 600 });
	await startCampaign(page);
	for (const command of REFERENCE) await play(page, command);
	const replay = page.getByRole("button", { name: "Replay" });
	await replay.scrollIntoViewIfNeeded();
	expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

	await replay.click();
	await expect(page.getByRole("button", { name: "End Week", exact: true })).toBeFocused();
	expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("the event log is a named, keyboard-focusable region with a focus ring", async ({ page }) => {
	await startCampaign(page);
	const log = page.getByRole("region", { name: "Event log" });
	await expect(log).toHaveAttribute("tabindex", "0");
	const before = await log.evaluate((element) => getComputedStyle(element).boxShadow);
	for (let presses = 0; presses < 20 && !(await log.evaluate((element) => element === document.activeElement)); presses++) {
		await page.keyboard.press("Tab");
	}
	await expect(log).toBeFocused();
	expect(await log.evaluate((element) => getComputedStyle(element).boxShadow)).not.toBe(before);
});
