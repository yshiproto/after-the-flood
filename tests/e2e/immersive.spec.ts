import { expect, test } from "@playwright/test";
import { play } from "./play";
import { startCampaign } from "./start";

test("repairing Harbor reduces its pump queue and changes the damaged landmark", async ({ page }) => {
	await startCampaign(page, "?debug=1");
	const map = page.getByRole("img", { name: /^Town map/ });
	await expect(map).toHaveAccessibleName(/Harbor: flood-damaged pump, no clinic\./);
	const before = await page.evaluate(() => window.__atf?.queues.harbor);
	expect(before).toBe(9);
	await play(page, { type: "act", kind: "repairWater", district: "harbor" });
	await expect(map).toHaveAccessibleName(/Harbor: repaired pump, no clinic\./);
	const after = await page.evaluate(() => window.__atf?.queues.harbor);
	expect(after).toBe(6);
	expect(after).toBeLessThan(before!);
});

test.describe("with reduced motion", () => {
	test.use({ reducedMotion: "reduce" });
	test("keeps residents visible without document animations or idle canvas frames", async ({ page }) => {
		await page.addInitScript(() => {
			let draws = 0;
			const context = CanvasRenderingContext2D.prototype;
			const original: unknown = Reflect.get(context, "drawImage");
			if (typeof original !== "function") throw new Error("Canvas 2D drawImage is unavailable");
			Reflect.set(context, "drawImage", function (this: CanvasRenderingContext2D, ...args: unknown[]) {
				draws++;
				return original.apply(this, args);
			});
			Object.defineProperty(window, "atfCanvasFrames", { get: () => draws });
		});
		await startCampaign(page, "?debug=1");
		expect(await page.evaluate(() => window.__atf?.queues.harbor)).toBe(9);
		expect(await page.evaluate(() => document.getAnimations())).toHaveLength(0);
		await page.waitForTimeout(100);
		const frames = await page.evaluate(() => Reflect.get(window, "atfCanvasFrames"));
		await page.waitForTimeout(200);
		expect(await page.evaluate(() => Reflect.get(window, "atfCanvasFrames"))).toBe(frames);
	});
});
