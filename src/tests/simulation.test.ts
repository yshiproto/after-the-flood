import { describe, expect, it } from "vitest";
import { createInitialState } from "../game/initialState";
import { continueFromReport, projectWeek, resolveWeek, step } from "../game/simulation";
import type { ActionKind, Command, DistrictId, GameState } from "../game/types";

const act = (kind: ActionKind, district: DistrictId): Command => ({ type: "act", kind, district });

const casesOf = (state: GameState) => {
	const { districtResults: r, townNewCases, townUntreated } = projectWeek(state);
	return {
		harbor: [r.harbor.newCases, r.harbor.untreated],
		market: [r.market.newCases, r.market.untreated],
		ridge: [r.ridge.newCases, r.ridge.untreated],
		town: [townNewCases, townUntreated],
	};
};

describe("simulation", () => {
	it("acceptance test 1: a new state has week 1, 2 AP, 90 credits, 10 kits, collaboration 45, and three districts with their populations", () => {
		const state = createInitialState();
		expect(state).toMatchObject({
			phase: "planning",
			week: 1,
			actionPoints: 2,
			credits: 90,
			supplyKits: 10,
			collaboration: 45,
			cumulativeUntreated: 0,
			history: [],
			weeklyActions: [],
			undoStack: [],
			saveVersion: 1,
		});
		expect(Object.keys(state.districts).sort()).toEqual(["harbor", "market", "ridge"]);
		expect(state.districts.harbor).toMatchObject({ population: 180, permanentWater: 20, sanitation: 25, baseCareCapacity: 0, exposureMultiplier: 1.25 });
		expect(state.districts.market).toMatchObject({ population: 240, permanentWater: 55, sanitation: 45, baseCareCapacity: 2, exposureMultiplier: 1.05 });
		expect(state.districts.ridge).toMatchObject({ population: 180, permanentWater: 85, sanitation: 75, baseCareCapacity: 3, exposureMultiplier: 0.9 });
	});

	it("acceptance test 2: the baseline week has Harbor 8/8, Market 6/4, Ridge 2/0, and the town 16/12", () => {
		expect(casesOf(createInitialState())).toEqual({ harbor: [8, 8], market: [6, 4], ridge: [2, 0], town: [16, 12] });
		const report = resolveWeek(createInitialState()).history[0];
		expect(report).toMatchObject({ week: 1, townNewCases: 16, townUntreated: 12, permanentTownWaterPercent: 54, waterGapPoints: 65 });
	});

	it("acceptance test 4: oral rehydration supplies lower untreated cases and leave new cases unchanged", () => {
		const before = createInitialState();
		const after = step(before, act("orsSupplies", "harbor"));
		expect(casesOf(after).harbor).toEqual([8, 2]);
		expect(casesOf(after).town).toEqual([16, 6]);
		expect(projectWeek(after).districtResults.harbor.newCases).toBe(projectWeek(before).districtResults.harbor.newCases);
	});

	it("acceptance test 5: a treatment point adds recurring capacity, leaves new cases unchanged, and cannot be built twice", () => {
		const built = step(createInitialState(), act("treatmentPoint", "harbor"));
		expect(casesOf(built).harbor).toEqual([8, 2]);
		const nextWeek = continueFromReport(resolveWeek(built));
		expect(projectWeek(nextWeek).districtResults.harbor).toMatchObject({ careCapacity: 6, newCases: 8, untreated: 2 });
		expect(step(nextWeek, act("treatmentPoint", "harbor"))).toBe(nextWeek);
	});

	it("acceptance test 7: water delivery and ORS apply to the current week and are gone before the next week's actions", () => {
		const planned = [act("waterDelivery", "harbor"), act("orsSupplies", "harbor")].reduce(step, createInitialState());
		expect(projectWeek(planned).districtResults.harbor).toMatchObject({ effectiveWater: 45, permanentWater: 20, careCapacity: 6, newCases: 7, untreated: 1 });
		const report = resolveWeek(planned);
		expect(report.history[0]?.districtResults.harbor).toMatchObject({ effectiveWater: 45, newCases: 7, untreated: 1 });
		const nextWeek = continueFromReport(report);
		expect(nextWeek.districts.harbor).toMatchObject({ temporaryWater: 0, temporaryORSCapacity: 0, permanentWater: 20 });
		expect(casesOf(nextWeek).harbor).toEqual([8, 8]);
		expect(step(nextWeek, act("waterDelivery", "harbor")).districts.harbor.temporaryWater).toBe(25);
	});

	it("effective water clamps to 100% when a delivery lands on high permanent coverage", () => {
		const delivered = step(createInitialState(), act("waterDelivery", "ridge"));
		expect(projectWeek(delivered).districtResults.ridge).toMatchObject({ permanentWater: 85, effectiveWater: 100 });
	});

	it("the projection shown during planning equals the report that End Week stores", () => {
		const planned = [act("repairWater", "harbor"), act("orsSupplies", "market")].reduce(step, createInitialState());
		const { week, actionsTaken, ...stored } = resolveWeek(planned).history[0]!;
		expect(stored).toEqual(projectWeek(planned));
		expect(week).toBe(1);
		expect(actionsTaken).toEqual([
			{ kind: "repairWater", district: "harbor" },
			{ kind: "orsSupplies", district: "market" },
		]);
	});

	it("end week adds town untreated cases to the cumulative count and is a no-op outside planning", () => {
		const resolved = step(createInitialState(), { type: "endWeek" });
		expect(resolved).toMatchObject({ phase: "report", cumulativeUntreated: 12 });
		expect(step(resolved, { type: "endWeek" })).toBe(resolved);
		const week2 = [{ type: "continue" }, { type: "endWeek" }] satisfies Command[];
		expect(week2.reduce(step, resolved).cumulativeUntreated).toBe(24);
	});

	it("reset returns a fresh campaign from any phase", () => {
		const midCampaign = [act("repairWater", "harbor"), { type: "endWeek" }, { type: "continue" }] satisfies Command[];
		expect(step(midCampaign.reduce(step, createInitialState()), { type: "reset" })).toEqual(createInitialState());
	});

	it("step never mutates the state it receives", () => {
		const deepFreeze = <T>(value: T): T => {
			if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
				Object.freeze(value);
				Object.values(value).forEach(deepFreeze);
			}
			return value;
		};
		const commands: Command[] = [
			act("coDesign", "harbor"),
			act("repairWater", "harbor"),
			{ type: "undo" },
			act("waterDelivery", "market"),
			{ type: "endWeek" },
			{ type: "continue" },
			act("orsSupplies", "ridge"),
			act("treatmentPoint", "market"),
			{ type: "endWeek" },
			{ type: "continue" },
			{ type: "reset" },
		];
		let state = deepFreeze(createInitialState());
		for (const command of commands) state = deepFreeze(step(state, command));
		expect(state).toEqual(createInitialState());
	});
});
