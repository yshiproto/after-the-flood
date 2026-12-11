import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import type { ActionKind, Command, DistrictId } from "../../src/game/types";

const DISTRICT_NAMES: Readonly<Record<DistrictId, string>> = {
	harbor: "Harbor",
	market: "Market",
	ridge: "Ridge",
};

const ACTION_NAMES: Readonly<Record<ActionKind, string>> = {
	repairWater: "Repair water system",
	improveSanitation: "Improve sanitation",
	treatmentPoint: "Establish treatment point",
	waterDelivery: "Emergency safe-water delivery",
	orsSupplies: "Distribute oral rehydration supplies",
	coDesign: "Co-design with residents",
};

type Expected = Readonly<{
	tier: string;
	met: number;
	townWater: string;
	waterGap: string;
	newCases: string;
	untreated: string;
	collaboration: string;
}>;

const readRoute = (name: string): readonly Command[] =>
	JSON.parse(readFileSync(new URL(`../../routes/${name}.json`, import.meta.url), "utf8")) as Command[];

async function play(page: Page, command: Command) {
	const report = page.getByRole("dialog", { name: /Week \d+ report/ });
	switch (command.type) {
		case "act": {
			const district = DISTRICT_NAMES[command.district];
			await page.getByRole("tab", { name: district }).click();
			await page.getByRole("button", { name: `${ACTION_NAMES[command.kind]} in ${district}` }).click();
			return;
		}
		case "endWeek": {
			await page.getByRole("button", { name: "End Week", exact: true }).click();
			const confirm = page.getByRole("dialog", { name: /End Week \d+\?/ });
			if (await confirm.isVisible()) await confirm.getByRole("button", { name: "End Week" }).click();
			await expect(report).toBeVisible();
			return;
		}
		case "continue":
			await report.getByRole("button", { name: "Continue" }).click();
			await expect(report).toBeHidden();
			return;
		case "undo":
		case "reset":
			throw new Error(`The HUD has no ${command.type} control yet`);
	}
}

async function expectResults(page: Page, expected: Expected) {
	const results = page.getByRole("main");
	await expect(results.getByRole("heading", { level: 2 })).toHaveText(expected.tier);
	await expect(results.getByText(`${expected.met} of 5 targets met`)).toBeVisible();
	const row = (name: string) => results.getByRole("row", { name: new RegExp(`^${name}`) });
	await expect(row("Permanent town safe water").getByRole("cell").first()).toHaveText(expected.townWater);
	await expect(row("Water gap between districts").getByRole("cell").first()).toHaveText(expected.waterGap);
	await expect(row("Final-week new cases").getByRole("cell").first()).toHaveText(expected.newCases);
	await expect(row("Final-week untreated cases").getByRole("cell").first()).toHaveText(expected.untreated);
	await expect(row("Collaboration").getByRole("cell").first()).toHaveText(expected.collaboration);
}

const ROUTES: ReadonlyArray<{ route: string; expected: Expected }> = [
	{
		route: "reference",
		expected: {
			tier: "Equitable Recovery",
			met: 5,
			townWater: "86%",
			waterGap: "10 percentage points",
			newCases: "10",
			untreated: "2",
			collaboration: "55",
		},
	},
	{
		route: "ignore-harbor",
		expected: {
			tier: "Unfinished Recovery",
			met: 2,
			townWater: "76%",
			waterGap: "80 percentage points",
			newCases: "13",
			untreated: "8",
			collaboration: "55",
		},
	},
];

for (const { route, expected } of ROUTES) {
	test(`plays routes/${route}.json by clicks and reaches ${expected.tier}`, async ({ page }) => {
		await page.goto("/");
		for (const command of readRoute(route)) await play(page, command);
		await expectResults(page, expected);
	});
}
