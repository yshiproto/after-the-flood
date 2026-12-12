import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import type { ActionKind, Command, DistrictId } from "../../src/game/types";

export const DISTRICT_NAMES: Readonly<Record<DistrictId, string>> = {
	harbor: "Harbor",
	market: "Market",
	ridge: "Ridge",
};

export const ACTION_NAMES: Readonly<Record<ActionKind, string>> = {
	repairWater: "Repair water system",
	improveSanitation: "Improve sanitation",
	treatmentPoint: "Establish treatment point",
	waterDelivery: "Emergency safe-water delivery",
	orsSupplies: "Distribute oral rehydration supplies",
	coDesign: "Co-design with residents",
};

export const readRoute = (name: string): readonly Command[] =>
	JSON.parse(readFileSync(new URL(`../../routes/${name}.json`, import.meta.url), "utf8")) as Command[];

export async function play(page: Page, command: Command) {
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
			await page.getByRole("button", { name: "Undo Last Action" }).click();
			return;
		case "reset":
			throw new Error("reset needs its confirmation dialog");
	}
}
