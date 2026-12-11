import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createInitialState } from "../game/initialState";
import { evaluateEnding } from "../game/scoring";
import { step } from "../game/simulation";
import type { Command, GameState, Tier } from "../game/types";

type Expected = Readonly<{
	water: number;
	gap: number;
	newCases: number;
	untreated: number;
	collaboration: number;
	met: number;
	tier: Tier;
	credits: number;
	kits: number;
	cumulativeUntreated: number;
	harbor: Readonly<{ water: number; sanitation: number }>;
	weeklyTown: string;
}>;

const REFERENCE: Expected = {
	water: 86,
	gap: 10,
	newCases: 10,
	untreated: 2,
	collaboration: 55,
	met: 5,
	tier: "equitableRecovery",
	credits: 61,
	kits: 15,
	cumulativeUntreated: 24,
	harbor: { water: 80, sanitation: 25 },
	weeklyTown: "14/4 12/4 12/4 12/4 10/2 10/2 10/2 10/2",
};

const EXPECTED: Readonly<Record<string, Expected>> = {
	reference: REFERENCE,
	"double-continue": REFERENCE,
	"no-codesign": { ...REFERENCE, water: 84, gap: 5, collaboration: 45, met: 4, tier: "partialStabilization", credits: 69 },
	"do-nothing": {
		water: 54,
		gap: 65,
		newCases: 16,
		untreated: 12,
		collaboration: 45,
		met: 0,
		tier: "unfinishedRecovery",
		credits: 202,
		kits: 15,
		cumulativeUntreated: 96,
		harbor: { water: 20, sanitation: 25 },
		weeklyTown: "16/12 16/12 16/12 16/12 16/12 16/12 16/12 16/12",
	},
	"ignore-harbor": {
		water: 76,
		gap: 80,
		newCases: 13,
		untreated: 8,
		collaboration: 55,
		met: 2,
		tier: "unfinishedRecovery",
		credits: 37,
		kits: 15,
		cumulativeUntreated: 70,
		harbor: { water: 20, sanitation: 25 },
		weeklyTown: "14/10 14/10 14/10 14/8 14/8 13/8 13/8 13/8",
	},
	"delivery-only": {
		water: 54,
		gap: 65,
		newCases: 15,
		untreated: 11,
		collaboration: 45,
		met: 0,
		tier: "unfinishedRecovery",
		credits: 106,
		kits: 7,
		cumulativeUntreated: 88,
		harbor: { water: 20, sanitation: 25 },
		weeklyTown: "15/11 15/11 15/11 15/11 15/11 15/11 15/11 15/11",
	},
	guards: {
		water: 64,
		gap: 30,
		newCases: 13,
		untreated: 4,
		collaboration: 55,
		met: 1,
		tier: "unfinishedRecovery",
		credits: 76,
		kits: 15,
		cumulativeUntreated: 33,
		harbor: { water: 55, sanitation: 50 },
		weeklyTown: "15/5 14/4 14/4 13/4 13/4 13/4 13/4 13/4",
	},
	"care-only": {
		water: 54,
		gap: 65,
		newCases: 16,
		untreated: 6,
		collaboration: 45,
		met: 0,
		tier: "unfinishedRecovery",
		credits: 167,
		kits: 15,
		cumulativeUntreated: 44,
		harbor: { water: 20, sanitation: 25 },
		weeklyTown: "16/2 16/6 16/6 16/6 16/6 16/6 16/6 16/6",
	},
	"codesign-bonus": {
		water: 54,
		gap: 65,
		newCases: 15,
		untreated: 11,
		collaboration: 55,
		met: 1,
		tier: "unfinishedRecovery",
		credits: 146,
		kits: 15,
		cumulativeUntreated: 89,
		harbor: { water: 20, sanitation: 80 },
		weeklyTown: "16/12 15/11 15/11 15/11 15/11 15/11 15/11 15/11",
	},
	undo: {
		water: 63,
		gap: 35,
		newCases: 14,
		untreated: 10,
		collaboration: 45,
		met: 0,
		tier: "unfinishedRecovery",
		credits: 167,
		kits: 15,
		cumulativeUntreated: 82,
		harbor: { water: 50, sanitation: 25 },
		weeklyTown: "16/12 14/10 14/10 14/10 14/10 14/10 14/10 14/10",
	},
};

const ROUTES_DIR = new URL("../../routes/", import.meta.url);
const ROUTE_NAMES = readdirSync(ROUTES_DIR)
	.filter((file) => file.endsWith(".json"))
	.map((file) => file.slice(0, -".json".length))
	.sort();

const loadRoute = (name: string) => JSON.parse(readFileSync(new URL(`${name}.json`, ROUTES_DIR), "utf8")) as Command[];

const replayCli = (...args: string[]) =>
	execFileSync(process.execPath, ["--import", "tsx", "scripts/replay.ts", ...args], { encoding: "utf8", stdio: "pipe" })
		.trimEnd()
		.split("\n");

describe("routes", () => {
	it("every route file has expected final numbers and every expectation has a route file", () => {
		expect(ROUTE_NAMES).toEqual(Object.keys(EXPECTED).sort());
	});

	for (const name of ROUTE_NAMES) {
		it(`${name} replays through step to its expected week 8 results`, () => {
			const final = loadRoute(name).reduce(step, createInitialState());
			const expected = EXPECTED[name]!;
			const lastWeek = final.history.at(-1)!;
			const { met, tier } = evaluateEnding(final);
			expect(final.phase).toBe("results");
			expect({
				water: lastWeek.permanentTownWaterPercent,
				gap: lastWeek.waterGapPoints,
				newCases: lastWeek.townNewCases,
				untreated: lastWeek.townUntreated,
				collaboration: final.collaboration,
				met,
				tier,
				credits: final.credits,
				kits: final.supplyKits,
				cumulativeUntreated: final.cumulativeUntreated,
				harbor: { water: final.districts.harbor.permanentWater, sanitation: final.districts.harbor.sanitation },
				weeklyTown: final.history.map((r) => `${r.townNewCases}/${r.townUntreated}`).join(" "),
			}).toEqual(expected);
		});
	}

	it("double-continue reaches the same final state as reference", () => {
		const reference = loadRoute("reference").reduce(step, createInitialState());
		expect(loadRoute("double-continue").reduce(step, createInitialState())).toEqual(reference);
	});

	it("delivery-only holds Harbor at 7 new cases and 20% permanent water every week", () => {
		const final = loadRoute("delivery-only").reduce(step, createInitialState());
		for (const report of final.history) {
			expect(report.districtResults.harbor, `week ${report.week}`).toMatchObject({ newCases: 7, permanentWater: 20, effectiveWater: 45 });
		}
	});

	it("undo route returns to the week 1 start after two undos and leaves the stored report alone", () => {
		const commands = loadRoute("undo");
		const states: GameState[] = [createInitialState()];
		for (const command of commands) states.push(step(states.at(-1)!, command));
		expect(states[4]).toEqual(createInitialState());
		const reportIndex = commands.findIndex((c) => c.type === "endWeek") + 1;
		expect(commands[reportIndex]).toEqual({ type: "undo" });
		expect(states[reportIndex + 1]).toBe(states[reportIndex]);
	});

	it("the replay CLI prints the reference week 8 line and the ending JSON", () => {
		const lines = replayCli("routes/reference.json");
		const week8 = lines.find((line) => line.startsWith("week 8 "));
		expect(week8).toContain("new=10 untreated=2 water=86% gap=10pp collab=55");
		expect(week8).toContain("credits=61 kits=15 ap=2");
		expect(week8).toContain("harbor new=4 untreated=0");
		expect(JSON.parse(lines.at(-1)!)).toMatchObject({ tier: "equitableRecovery", met: 5 });
		expect(lines.filter((line) => /credits=-/.test(line))).toEqual([]);
	});

	it("the replay CLI prints double-continue identical to reference, line for line", () => {
		expect(replayCli("routes/double-continue.json")).toEqual(replayCli("routes/reference.json"));
	});

	it("the replay CLI prints one blocked line with a reason for each guard", () => {
		const blocked = replayCli("routes/guards.json").filter((line) => line.startsWith("blocked "));
		expect(blocked).toEqual([
			"blocked waterDelivery harbor Harbor already received a water delivery this week.",
			"blocked coDesign ridge No actions remaining this week.",
			"blocked repairWater harbor The week report is open.",
			"blocked orsSupplies harbor Needs 4 kits, you have 3.",
			"blocked treatmentPoint harbor Harbor already has a new treatment point.",
			"blocked coDesign harbor Co-design with Harbor residents already happened this campaign.",
			"blocked repairWater harbor Needs 35 credits, you have 12.",
		]);
	});

	it("the replay CLI rejects a malformed route with exit code 2", () => {
		expect(() => replayCli("package.json")).toThrow(expect.objectContaining({ status: 2 }));
	});
});
