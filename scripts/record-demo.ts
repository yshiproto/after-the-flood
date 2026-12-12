import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect, type Locator, type Page } from "@playwright/test";
import { build, preview } from "vite";
import { ACTION_LABELS } from "../src/components/ActionCard";
import { DISTRICT_START } from "../src/game/config";
import type { ActionKind, DistrictId } from "../src/game/types";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const MEDIA = join(ROOT, "media");
const OUTPUT = join(MEDIA, "demo.mp4");
const CAPTIONS = join(MEDIA, "demo.vtt");
const VIEWPORT = { width: 1280, height: 720 } as const;
const CAPTION_BAND = 100;
const BAND_COLOR = "#2b231c";
const DURATION_RANGE = { min: 60, max: 90 } as const;
const FOCUS_PAUSE = 600;

type Scene = Readonly<{ caption: string; run: (page: Page) => Promise<void>; hold: number }>;
type Cue = Readonly<{ start: number; end: number; text: string }>;

async function press(page: Page, target: Locator) {
	await target.focus();
	await page.waitForTimeout(FOCUS_PAUSE);
	await page.keyboard.press("Enter");
}

const selectDistrict = (page: Page, district: DistrictId) =>
	press(page, page.getByRole("tab", { name: DISTRICT_START[district].name }));

async function apply(page: Page, kind: ActionKind, district: DistrictId) {
	await selectDistrict(page, district);
	const name = DISTRICT_START[district].name;
	await press(page, page.getByRole("button", { name: `${ACTION_LABELS[kind]} in ${name}` }));
}

const reportDialog = (page: Page) => page.getByRole("dialog", { name: /Week \d+ report/ });

async function endWeek(page: Page) {
	await press(page, page.getByRole("button", { name: "End Week", exact: true }));
	const confirm = page.getByRole("dialog", { name: /End Week \d+\?/ });
	if (await confirm.isVisible()) await press(page, confirm.getByRole("button", { name: "End Week" }));
	await expect(reportDialog(page)).toBeVisible();
}

async function continueWeek(page: Page) {
	await press(page, reportDialog(page).getByRole("button", { name: "Continue" }));
	await expect(reportDialog(page)).toBeHidden();
}

async function quietWeek(page: Page) {
	await endWeek(page);
	await page.waitForTimeout(400);
	await continueWeek(page);
}

const SCENES: readonly Scene[] = [
	{
		caption: "After the Flood is a short strategy game about a fictional coastal town recovering from a flood.",
		run: async () => {},
		hold: 4500,
	},
	{
		caption: "You work with residents for eight weeks. Each week you have two actions and a limited budget.",
		run: async (page) => {
			await press(page, page.getByRole("button", { name: "Play", exact: true }));
			await expect(page.getByRole("dialog", { name: "Choose a district" })).toBeVisible();
		},
		hold: 3000,
	},
	{
		caption: "Harbor sits lowest by the water. It starts with 20% safe water and no clinic of its own.",
		run: async (page) => {
			await press(page, page.getByRole("dialog", { name: "Choose a district" }).getByRole("button", { name: "Skip" }));
			await selectDistrict(page, "harbor");
		},
		hold: 4500,
	},
	{
		caption: "Week 1. An emergency water delivery costs 12 credits and 3 supply kits. It protects Harbor this week only.",
		run: (page) => apply(page, "waterDelivery", "harbor"),
		hold: 4000,
	},
	{
		caption: "Harbor's effective water rises to 45% for this week. Its permanent water stays at 20%.",
		run: async () => {},
		hold: 4000,
	},
	{
		caption: "A treatment point gives people who fall ill access to rehydration and referral. It lowers untreated cases, not new ones.",
		run: (page) => apply(page, "treatmentPoint", "harbor"),
		hold: 4000,
	},
	{
		caption: "The week report compares all three districts instead of only the town average.",
		run: endWeek,
		hold: 4500,
	},
	{
		caption: "Week 2. The delivery has ended, so Harbor is back to 20% safe water.",
		run: async (page) => {
			await continueWeek(page);
			await selectDistrict(page, "harbor");
		},
		hold: 3500,
	},
	{
		caption: "A permanent water repair costs 35 credits, nearly three deliveries. It keeps protecting Harbor every week after.",
		run: (page) => apply(page, "repairWater", "harbor"),
		hold: 4500,
	},
	{
		caption: "Harbor's permanent safe water is now 50%, and it stays there.",
		run: async () => {},
		hold: 3000,
	},
	{
		caption: "Co-design plans the next repair with Market residents, who know where the water lines fail.",
		run: (page) => apply(page, "coDesign", "market"),
		hold: 3500,
	},
	{
		caption: "Short-term supplies are vital, but repeated deliveries cannot replace reliable infrastructure.",
		run: endWeek,
		hold: 4500,
	},
	{
		caption: "The rest of the budget goes to lasting repairs: Harbor again in Week 3, then Market in Week 5.",
		run: async (page) => {
			await continueWeek(page);
			await apply(page, "repairWater", "harbor");
			await quietWeek(page);
			await quietWeek(page);
			await apply(page, "repairWater", "market");
			await quietWeek(page);
			await quietWeek(page);
			await quietWeek(page);
			await endWeek(page);
			await continueWeek(page);
			await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toBeVisible();
		},
		hold: 1500,
	},
	{
		caption: "After eight weeks, Harbor has 80% safe water, and the gap between districts is down from 65 to 10 points.",
		run: async (page) => {
			await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText("Equitable Recovery");
		},
		hold: 5500,
	},
	{
		caption: "The town and its numbers are fictional. Sources and the model's limits are listed in the game.",
		run: (page) => press(page, page.getByRole("main").getByRole("button", { name: "Sources" })),
		hold: 5000,
	},
];

const vttTime = (ms: number) => {
	const total = Math.max(0, Math.round(ms));
	const hours = Math.floor(total / 3_600_000);
	const minutes = Math.floor(total / 60_000) % 60;
	const seconds = Math.floor(total / 1000) % 60;
	const pad = (value: number, width = 2) => String(value).padStart(width, "0");
	return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${pad(total % 1000, 3)}`;
};

async function renderCaption(page: Page, text: string, path: string) {
	await page.setContent(
		`<body style="margin:0;background:${BAND_COLOR}"><div style="box-sizing:border-box;width:${VIEWPORT.width}px;height:${CAPTION_BAND}px;padding:0 60px;display:flex;align-items:center;justify-content:center;text-align:center;font:500 26px/1.3 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#fffaf2"></div></body>`,
	);
	await page.locator("div").evaluate((caption, value) => (caption.textContent = value), text);
	await page.screenshot({ path, clip: { x: 0, y: 0, width: VIEWPORT.width, height: CAPTION_BAND } });
}

function burnCaptions(video: string, trimMs: number, cues: readonly Cue[], images: readonly string[]) {
	const height = VIEWPORT.height + CAPTION_BAND;
	const seconds = (ms: number) => (ms / 1000).toFixed(3);
	const chain = cues.map(
		(cue, index) =>
			`[v${index}][${index + 1}:v]overlay=0:${VIEWPORT.height}:enable='between(t,${seconds(cue.start)},${seconds(cue.end)})'[v${index + 1}]`,
	);
	const filter = [`[0:v]fps=30,pad=${VIEWPORT.width}:${height}:0:0:color=${BAND_COLOR}[v0]`, ...chain].join(";");
	execFileSync(
		"ffmpeg",
		[
			"-hide_banner",
			"-loglevel",
			"error",
			"-y",
			"-ss",
			seconds(trimMs),
			"-i",
			video,
			...images.flatMap((image) => ["-i", image]),
			"-i",
			CAPTIONS,
			"-filter_complex",
			filter,
			"-map",
			`[v${cues.length}]`,
			"-map",
			`${images.length + 1}:s`,
			"-t",
			seconds(cues.at(-1)!.end),
			"-c:v",
			"libx264",
			"-pix_fmt",
			"yuv420p",
			"-crf",
			"20",
			"-c:s",
			"mov_text",
			"-metadata:s:s:0",
			"language=eng",
			"-disposition:s:0",
			"0",
			"-movflags",
			"+faststart",
			OUTPUT,
		],
		{ stdio: "inherit" },
	);
}

async function main() {
	const work = mkdtempSync(join(tmpdir(), "atf-demo-"));
	const outDir = join(work, "dist");
	await build({ root: ROOT, logLevel: "warn", build: { outDir, emptyOutDir: true } });
	const server = await preview({ root: ROOT, logLevel: "silent", build: { outDir }, preview: { port: 0, strictPort: false } });
	const url = server.resolvedUrls?.local[0];
	if (!url) throw new Error("vite preview did not report a local URL");

	const browser = await chromium.launch({ channel: "chrome" });
	try {
		const context = await browser.newContext({
			viewport: VIEWPORT,
			recordVideo: { dir: work, size: VIEWPORT },
		});
		const page = await context.newPage();
		const videoStart = Date.now();
		await page.goto(url);
		await expect(page.getByRole("button", { name: "Play", exact: true })).toBeFocused();
		const runStart = Date.now();

		const starts: number[] = [];
		for (const scene of SCENES) {
			starts.push(Date.now() - runStart);
			await scene.run(page);
			await page.waitForTimeout(scene.hold);
		}
		const runEnd = Date.now() - runStart;
		await context.close();
		const video = await page.video()?.path();
		if (!video) throw new Error("Playwright recorded no video");

		const cues = SCENES.map((scene, index) => ({
			start: starts[index]!,
			end: starts[index + 1] ?? runEnd,
			text: scene.caption,
		}));
		mkdirSync(MEDIA, { recursive: true });
		const vtt = cues.map((cue, index) => `${index + 1}\n${vttTime(cue.start)} --> ${vttTime(cue.end)}\n${cue.text}\n`);
		writeFileSync(CAPTIONS, `WEBVTT\n\n${vtt.join("\n")}`);

		const captionPage = await browser.newPage({ viewport: { width: VIEWPORT.width, height: CAPTION_BAND } });
		const images = cues.map((_, index) => join(work, `caption-${index}.png`));
		for (const [index, cue] of cues.entries()) await renderCaption(captionPage, cue.text, images[index]!);

		burnCaptions(video, runStart - videoStart, cues, images);
	} finally {
		await browser.close();
		await server.close();
	}
	rmSync(work, { recursive: true, force: true });

	const duration = Number(
		execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", OUTPUT], {
			encoding: "utf8",
		}),
	);
	if (duration < DURATION_RANGE.min || duration > DURATION_RANGE.max) {
		throw new Error(`${OUTPUT} runs ${duration.toFixed(1)} s, outside ${DURATION_RANGE.min} to ${DURATION_RANGE.max} s`);
	}
	console.log(`wrote ${OUTPUT} (${duration.toFixed(1)} s) and ${CAPTIONS}`);
}

await main();
