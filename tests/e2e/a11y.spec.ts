import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { ACTION_NAMES, play, readRoute } from "./play";
import { startCampaign } from "./start";

const REFERENCE = readRoute("reference");
const WEEK_ONE = REFERENCE.slice(0, REFERENCE.findIndex((command) => command.type === "continue") + 1);
const FOCUS_RING = "rgb(11, 92, 173)";
// Under parallel load, Firefox on the preview build passed a multi-screen axe test in 29.5 s and timed one out at 34.8 s.
const LONG_TEST_TIMEOUT_MS = 60_000;

async function expectNoSeriousViolations(page: Page) {
	const { violations } = await new AxeBuilder({ page }).analyze();
	const serious = violations
		.filter(({ impact }) => impact === "serious" || impact === "critical")
		.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`);
	expect(serious).toEqual([]);
}

const applyButtons = (page: Page) =>
	Object.values(ACTION_NAMES).map((action) => page.getByRole("button", { name: new RegExp(`^${action} in `) }));

const endWeekButton = (page: Page) => page.getByRole("button", { name: "End Week", exact: true });

async function expectOnTop(control: Locator) {
	const onTop = await control.evaluate((element) => {
		const { left, top, width, height } = element.getBoundingClientRect();
		return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
	});
	expect(onTop, `${await control.textContent()} is not covered`).toBe(true);
}

async function expectNoHorizontalOverflow(page: Page) {
	const overflow = await page.evaluate(() => {
		const scrollers = [document.documentElement, ...document.querySelectorAll("dialog[open], [role='dialog']")];
		return scrollers.filter((element) => element.scrollWidth > element.clientWidth).map((element) => element.outerHTML.slice(0, 80));
	});
	expect(overflow).toEqual([]);
}

test.describe("axe finds no serious or critical violations", () => {
	test.describe.configure({ timeout: LONG_TEST_TIMEOUT_MS });

	test("on the title screen", async ({ page }) => {
		await page.goto("/");
		await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
		await expectNoSeriousViolations(page);
	});

	test("on Sources", async ({ page }) => {
		await page.goto("/");
		await page.getByRole("button", { name: "Sources" }).click();
		await expect(page.getByRole("dialog", { name: "Sources and credits" })).toBeVisible();
		await expectNoSeriousViolations(page);
	});

	test("on planning", async ({ page }) => {
		await startCampaign(page);
		await expectNoSeriousViolations(page);
	});

	test("on the week report", async ({ page }) => {
		await startCampaign(page);
		await play(page, { type: "endWeek" });
		await expectNoSeriousViolations(page);
	});

	test("on Results", async ({ page }) => {
		await startCampaign(page);
		for (const command of readRoute("do-nothing")) await play(page, command);
		await expect(page.getByRole("heading", { level: 2, name: "Unfinished Recovery" })).toBeVisible();
		await expectNoSeriousViolations(page);
	});
});

test.describe("at 1280 by 720", () => {
	test.use({ viewport: { width: 1280, height: 720 } });

	test("every action button and End Week sit inside the viewport, uncovered, through the reference route", async ({
		page,
	}) => {
		test.setTimeout(LONG_TEST_TIMEOUT_MS);
		await startCampaign(page);
		for (const command of REFERENCE) {
			if (command.type === "endWeek") {
				for (const control of [...applyButtons(page), endWeekButton(page)]) {
					await expect(control).toBeInViewport({ ratio: 1 });
					await expectOnTop(control);
				}
			}
			await play(page, command);
		}
		await expect(page.getByRole("heading", { level: 2, name: "Equitable Recovery" })).toBeVisible();
	});

	test("Apply precedes the explainer in both tab and visual order", async ({ page, browserName }) => {
		await startCampaign(page);
		const card = page.locator(".action-card").first();
		const apply = card.getByRole("button", { name: /Apply to Harbor/ });
		const explainer = card.getByRole("button", { name: "How the model works" });
		await apply.focus();
		await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
		await expect(explainer).toBeFocused();
		const applyBox = await apply.boundingBox();
		const explainerBox = await explainer.boundingBox();
		expect(applyBox).not.toBeNull();
		expect(explainerBox).not.toBeNull();
		expect(applyBox!.y + applyBox!.height).toBeLessThanOrEqual(explainerBox!.y);
	});
});

test.describe("at 1024 by 768", () => {
	test.use({ viewport: { width: 1024, height: 768 } });

	test("the side panel stacks below the map, nothing scrolls sideways, and focus lands controls above the End Week bar", async ({
		page,
	}) => {
		await startCampaign(page);
		const map = await page.getByRole("img", { name: /^Town map/ }).boundingBox();
		const panel = await page.getByRole("complementary", { name: "Selected district" }).boundingBox();
		expect(panel?.y).toBeGreaterThan((map?.y ?? 0) + (map?.height ?? 0));
		await expectNoHorizontalOverflow(page);
		for (const control of applyButtons(page)) {
			await control.focus();
			await expectOnTop(control);
		}
		for (const command of WEEK_ONE) await play(page, command);
		await expect(page.locator("[data-stat='week'] dd")).toHaveText("2 of 8");
	});

	test("Help, the explainer, Sources, and the tutorial fit without sideways scrolling", async ({ page }) => {
		await startCampaign(page);
		for (const [opener, dialog] of [
			["Help", "Help"],
			["How the model works", "How the model works"],
			["Sources and credits", "Sources and credits"],
			["Show the tutorial", "Choose a district"],
		] as const) {
			if (opener === "Help") await page.getByRole("button", { name: "Help" }).click();
			else await page.getByRole("dialog", { name: "Help" }).getByRole("button", { name: opener }).click();
			await expect(page.getByRole("dialog", { name: dialog })).toBeVisible();
			await expectNoHorizontalOverflow(page);
			if (opener !== "Help") await page.keyboard.press("Escape");
		}
	});
});

test.describe("at 640 by 360 with a device scale factor of 2", () => {
	test.use({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 2 });

	test("a full week completes with every control reachable and no sideways scrolling", async ({ page }) => {
		await startCampaign(page);
		await expectNoHorizontalOverflow(page);
		for (const command of WEEK_ONE) {
			await play(page, command);
			await expectNoHorizontalOverflow(page);
		}
		await expect(page.locator("[data-stat='week'] dd")).toHaveText("2 of 8");
	});
});

test("a keyboard-only week reaches Week 2, and every focused control shows a ring", async ({ page, browserName }) => {
	const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
	const pressUntilFocused = async (name: string) => {
		for (let presses = 0; presses < 80; presses++) {
			await page.keyboard.press(tab);
			const focused = await page.evaluate(() => {
				const element = document.activeElement;
				return {
					name: element?.getAttribute("aria-label") ?? element?.textContent?.trim() ?? "",
					ring: element ? getComputedStyle(element).boxShadow : "",
				};
			});
			expect(focused.ring, `${focused.name} shows a focus ring`).toContain(FOCUS_RING);
			if (focused.name === name) return;
		}
		throw new Error(`Tab never reached ${name}`);
	};

	await page.goto("/");
	await expect(page.getByRole("button", { name: "Play", exact: true })).toBeFocused();
	await page.keyboard.press("Enter");
	const tutorial = page.getByRole("dialog", { name: "Choose a district" });
	await expect(tutorial.getByRole("button", { name: "Skip" })).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(tutorial).toBeHidden();

	for (const action of [
		"Repair water system in Harbor: Apply to Harbor",
		"Improve sanitation in Harbor: Apply to Harbor",
	]) {
		await pressUntilFocused(action);
		await page.keyboard.press("Enter");
	}
	await expect(page.locator("[data-stat='ap'] dd")).toHaveText("0 / 2");
	await pressUntilFocused("End Week");
	await page.keyboard.press("Enter");
	const report = page.getByRole("dialog", { name: "Week 1 report" });
	await expect(report.getByRole("button", { name: "Continue" })).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(report).toBeHidden();
	await expect(page.locator("[data-stat='week'] dd")).toHaveText("2 of 8");
});

test("WebKit focuses Skip when Play opens the tutorial", async ({ page, browserName }) => {
	test.skip(browserName !== "webkit", "WebKit-specific dialog focus");
	await page.goto("/");
	await expect(page.getByRole("button", { name: "Play", exact: true })).toBeFocused();
	await page.keyboard.press("Enter");
	const tutorial = page.getByRole("dialog", { name: "Choose a district" });
	await expect(tutorial).toBeVisible();
	await expect(tutorial.getByRole("button", { name: "Skip" })).toBeFocused();
	await page.keyboard.press("Alt+Tab");
	await expect(tutorial.getByRole("button", { name: "Next" })).toBeFocused();
});

test.describe("with reduced motion", () => {
	test.use({ reducedMotion: "reduce" });

	test("nothing animates through a week and the map draws no frames while idle", async ({ page }) => {
		await page.addInitScript(() => {
			let writes = 0;
			Object.defineProperty(window, "canvasWrites", { get: () => writes });
			const context = CanvasRenderingContext2D.prototype;
			const pixelWrites = ["clearRect", "fillRect", "strokeRect", "fill", "stroke", "drawImage", "fillText", "strokeText", "putImageData"];
			for (const method of pixelWrites) {
				const original: unknown = Reflect.get(context, method);
				if (typeof original !== "function") throw new Error(`CanvasRenderingContext2D has no ${method}`);
				Reflect.set(context, method, function (this: CanvasRenderingContext2D, ...args: unknown[]) {
					writes += 1;
					return original.apply(this, args);
				});
			}
		});

		await startCampaign(page);
		for (const command of WEEK_ONE) {
			await play(page, command);
			expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
		}
		// The last click's layout change reaches the map in the next rendering update, so idle starts two frames later.
		await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
		const map = page.getByRole("img", { name: /^Town map/ });
		const frame = await map.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
		const writes = await page.evaluate(() => Number(Reflect.get(window, "canvasWrites")));
		expect(writes).toBeGreaterThan(0);
		await page.waitForTimeout(500);
		expect(await page.evaluate(() => Number(Reflect.get(window, "canvasWrites")))).toBe(writes);
		expect(await map.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).toBe(frame);
		expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
	});
});

test("temporary and permanent effects carry a word and an icon, and targets carry a word and a mark", async ({ page }) => {
	await startCampaign(page);
	for (const durability of ["Permanent", "Temporary"]) {
		const badge = page.locator(".durability").filter({ hasText: durability }).first();
		await expect(badge).toBeVisible();
		await expect(badge.locator("svg")).toBeVisible();
	}
	for (const command of readRoute("do-nothing")) await play(page, command);
	const status = page.getByRole("cell", { name: "Not met" }).first();
	await expect(status).toBeVisible();
	expect(await status.evaluate((cell) => getComputedStyle(cell, "::before").content)).toContain("✗");
});

test("repairing Harbor water and building its treatment point change the map and its text alternatives", async ({
	page,
}) => {
	await startCampaign(page);
	const map = page.getByRole("img", { name: /^Town map/ });
	await expect(map).toHaveAccessibleName(/Harbor: flood-damaged pump, no clinic\./);
	const before = await map.screenshot();
	const size = () =>
		map.evaluate((canvas: HTMLCanvasElement) => ({
			width: canvas.getBoundingClientRect().width,
			height: canvas.getBoundingClientRect().height,
			pixelsWide: canvas.width,
			pixelsHigh: canvas.height,
		}));
	const initialSize = await size();

	await play(page, { type: "act", kind: "repairWater", district: "harbor" });
	await expect(map).toHaveAccessibleName(/Harbor: repaired pump, no clinic\./);
	const repaired = await map.screenshot();
	expect(repaired.equals(before)).toBe(false);
	expect(await size()).toEqual(initialSize);

	await play(page, { type: "act", kind: "treatmentPoint", district: "harbor" });
	await expect(map).toHaveAccessibleName(/Harbor: repaired pump, clinic\./);
	expect((await map.screenshot()).equals(repaired)).toBe(false);
	await expect.poll(size).toEqual(initialSize);
	const panel = page.getByRole("tabpanel", { name: "Harbor" });
	await expect(panel).toContainText("Its repaired pump and pipes now carry safe water.");
	await expect(panel).toContainText("A new treatment point now offers rehydration and referral here.");
});
