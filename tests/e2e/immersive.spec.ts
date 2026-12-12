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

test("the town keeps enough canvas and readable labels at both projector widths", async ({ page }) => {
	await page.addInitScript(() => {
		const labels = new Map<string, { text: string; font: number; left: number; top: number; width: number; height: number }>();
		Object.defineProperty(window, "atfCanvasLabels", { get: () => [...labels.values()] });
		const context = CanvasRenderingContext2D.prototype;
		const original: unknown = Reflect.get(context, "fillText");
		if (typeof original !== "function") throw new Error("Canvas 2D fillText is unavailable");
		Reflect.set(context, "fillText", function (this: CanvasRenderingContext2D, ...args: unknown[]) {
			if (this.canvas.classList.contains("map-canvas")) {
				const [text, x, y] = args as [string, number, number];
				const px = Number(this.font.match(/([\d.]+)px/)?.[1]);
				const factor = this.getTransform().a / devicePixelRatio;
				const width = this.measureText(text).width * factor;
				labels.set(text, {
					text,
					font: px * factor,
					left: x * factor - width / 2 - 6,
					top: y * factor - px * factor / 2 - 6,
					width: width + 12,
					height: px * factor + 12,
				});
			}
			return original.apply(this, args);
		});
	});
	await page.setViewportSize({ width: 1280, height: 720 });
	await startCampaign(page);
	for (const [width, height, minimum] of [[1280, 720, 40], [1024, 768, 30]] as const) {
		await page.setViewportSize({ width, height });
		const result = await page.evaluate(() => {
			const canvas = document.querySelector<HTMLCanvasElement>(".map-canvas");
			const log = document.querySelector<HTMLElement>(".event-log");
			if (!canvas || !log) throw new Error("The town or event log is missing");
			const bounds = canvas.getBoundingClientRect();
			const overlay = new Uint8Array(Math.ceil(bounds.width) * Math.ceil(bounds.height));
			const maskWidth = Math.ceil(bounds.width);
			const maskHeight = Math.ceil(bounds.height);
			const paint = (rect: { left: number; top: number; width: number; height: number }) => {
				const x0 = Math.max(0, Math.floor(rect.left));
				const y0 = Math.max(0, Math.floor(rect.top));
				const x1 = Math.min(maskWidth, Math.ceil(rect.left + rect.width));
				const y1 = Math.min(maskHeight, Math.ceil(rect.top + rect.height));
				for (let y = y0; y < y1; y++) overlay.fill(1, y * maskWidth + x0, y * maskWidth + x1);
			};
			const logBounds = log.getBoundingClientRect();
			paint({ left: logBounds.left - bounds.left, top: logBounds.top - bounds.top, width: logBounds.width, height: logBounds.height });
			const labels = Reflect.get(window, "atfCanvasLabels") as Array<{ text: string; font: number; left: number; top: number; width: number; height: number }>;
			for (const label of labels) paint(label);
			let pixels = 0;
			for (const value of overlay) pixels += value;
			const heights = new Int32Array(maskWidth);
			let largest = 0;
			for (let y = 0; y < maskHeight; y++) {
				for (let x = 0; x < maskWidth; x++) heights[x] = overlay[y * maskWidth + x] ? 0 : heights[x]! + 1;
				const stack: Array<[number, number]> = [];
				for (let x = 0; x <= maskWidth; x++) {
					const height = x < maskWidth ? heights[x]! : 0;
					let start = x;
					while (stack.length && stack[stack.length - 1]![1] >= height) {
						const [left, rows] = stack.pop()!;
						largest = Math.max(largest, rows * (x - left));
						start = left;
					}
					stack.push([start, height]);
				}
			}
			let minDOM = Infinity;
			for (const element of document.body.querySelectorAll("*")) {
				if (element === canvas || canvas.contains(element) || !element.checkVisibility({ visibilityProperty: true })) continue;
				if (![...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())) continue;
				const rect = element.getBoundingClientRect();
				if (rect.width > 1 && rect.height > 1) minDOM = Math.min(minDOM, Number.parseFloat(getComputedStyle(element).fontSize));
			}
			const area = maskWidth * maskHeight;
			return {
				canvasPercent: 100 * bounds.width * bounds.height / (innerWidth * innerHeight),
				overlayPercent: 100 * pixels / area,
				freePercent: 100 * largest / area,
				minDOM,
				minCanvas: Math.min(...labels.map(({ font }) => font)),
				labelNames: labels.filter(({ text }) => /^(HARBOR|MARKET|RIDGE)$/.test(text)).map(({ text }) => text),
			};
		});
		console.info(`ATF-8 ${width}x${height} canvas=${result.canvasPercent.toFixed(1)}% overlay=${result.overlayPercent.toFixed(1)}% free=${result.freePercent.toFixed(1)}% DOM=${result.minDOM}px canvasText=${result.minCanvas}px`);
		expect(result.canvasPercent).toBeGreaterThanOrEqual(minimum);
		expect(result.overlayPercent).toBeLessThanOrEqual(5);
		expect(result.freePercent).toBeGreaterThanOrEqual(90);
		expect(result.minDOM).toBeGreaterThanOrEqual(12);
		expect(result.minCanvas).toBeGreaterThanOrEqual(12);
		expect(result.labelNames).toEqual(["HARBOR"]);
		await expect(page.locator(".action-card .action-apply")).toHaveCount(6);
	}
});

test("a Harbor repair rebuilds the static town exactly once", async ({ page }) => {
	await startCampaign(page, "?debug=1");
	const before = await page.evaluate(() => window.__atf?.staticRebuilds());
	await play(page, { type: "act", kind: "repairWater", district: "harbor" });
	const after = await page.evaluate(() => window.__atf?.staticRebuilds());
	console.info(`ATF-8 static rebuilds after Harbor repair=${after! - before!}`);
	expect(after! - before!).toBe(1);
});
