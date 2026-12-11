import { describe, expect, it } from "vitest";
import { ACTIONS, canApplyAction, canUndo } from "../game/actions";
import { createInitialState } from "../game/initialState";
import { projectWeek, step } from "../game/simulation";
import type { ActionKind, Command, DistrictId, GameState } from "../game/types";

const act = (kind: ActionKind, district: DistrictId) => ({ type: "act", kind, district }) as const;
const endWeek: Command = { type: "endWeek" };
const cont: Command = { type: "continue" };
const undo: Command = { type: "undo" };
const run = (commands: readonly Command[], from: GameState = createInitialState()) => commands.reduce(step, from);
const resources = ({ credits, supplyKits, actionPoints }: GameState) => ({ credits, supplyKits, actionPoints });

const KINDS = Object.keys(ACTIONS) as ActionKind[];
const DISTRICTS: DistrictId[] = ["harbor", "market", "ridge"];

describe("actions", () => {
	it("acceptance test 3: one Harbor water repair moves water 20 to 50, credits 90 to 55, and AP 2 to 1", () => {
		const after = step(createInitialState(), act("repairWater", "harbor"));
		expect(after.districts.harbor.permanentWater).toBe(50);
		expect(resources(after)).toEqual({ credits: 55, supplyKits: 10, actionPoints: 1 });
	});

	it("each action charges its PRD cost in credits, kits, and one AP", () => {
		const costs: Record<ActionKind, [number, number]> = {
			repairWater: [35, 0],
			improveSanitation: [24, 0],
			treatmentPoint: [28, 0],
			waterDelivery: [12, 3],
			orsSupplies: [7, 4],
			coDesign: [8, 0],
		};
		for (const kind of KINDS) {
			const [credits, kits] = costs[kind];
			expect(resources(step(createInitialState(), act(kind, "market"))), kind).toEqual({
				credits: 90 - credits,
				supplyKits: 10 - kits,
				actionPoints: 1,
			});
		}
	});

	it("water and sanitation clamp at 100% and refuse a repeat once full", () => {
		const full = run([act("repairWater", "ridge"), act("improveSanitation", "ridge")]);
		expect(full.districts.ridge).toMatchObject({ permanentWater: 100, sanitation: 100 });
		const nextWeek = run([endWeek, cont], full);
		expect(canApplyAction(nextWeek, act("repairWater", "ridge"))).toEqual({ allowed: false, reason: "Ridge safe water is already at 100%." });
		expect(canApplyAction(nextWeek, act("improveSanitation", "ridge"))).toEqual({ allowed: false, reason: "Ridge sanitation is already at 100%." });
		const bonusOverflow = run([act("coDesign", "ridge"), act("improveSanitation", "ridge")]);
		expect(bonusOverflow.districts.ridge.sanitation).toBe(100);
	});

	it("acceptance test 6: co-design works once per district, adds 10 collaboration, and its +5 bonus is consumed by exactly one permanent WASH action", () => {
		const week1 = run([act("coDesign", "harbor"), act("improveSanitation", "harbor")]);
		expect(week1.collaboration).toBe(55);
		expect(week1.districts.harbor).toMatchObject({ sanitation: 55, coDesignDone: true, coDesignBonusPending: false });
		const week2 = run([endWeek, cont, act("improveSanitation", "harbor")], week1);
		expect(week2.districts.harbor.sanitation).toBe(80);
		expect(canApplyAction(week2, act("coDesign", "harbor")).allowed).toBe(false);
		expect(step(week2, act("coDesign", "harbor"))).toBe(week2);
		expect(step(week2, act("coDesign", "market")).collaboration).toBe(65);
	});

	it("the co-design bonus waits through temporary actions and weeks until a permanent water repair uses it", () => {
		const pending = run([act("coDesign", "market"), act("waterDelivery", "market"), endWeek, cont, act("treatmentPoint", "market")]);
		expect(pending.districts.market.coDesignBonusPending).toBe(true);
		const repaired = step(pending, act("repairWater", "market"));
		expect(repaired.districts.market).toMatchObject({ permanentWater: 90, coDesignBonusPending: false });
	});

	it("collaboration caps at 100", () => {
		const maxed = run([act("coDesign", "harbor"), act("coDesign", "market"), endWeek, cont, act("coDesign", "ridge")], {
			...createInitialState(),
			collaboration: 85,
		});
		expect(maxed.collaboration).toBe(100);
	});

	it("acceptance test 8: a refused action returns the same state, with a reason, for every guard", () => {
		const outOfAp = run([act("waterDelivery", "harbor"), act("orsSupplies", "harbor")]);
		const lowKits = run([endWeek, cont, act("waterDelivery", "market")], outOfAp);
		const lowCredits = { ...createInitialState(), credits: 34 };
		const report = step(createInitialState(), endWeek);
		const cases: [string, GameState, Extract<Command, { type: "act" }>, string][] = [
			["no AP", outOfAp, act("coDesign", "ridge"), "No actions remaining this week."],
			["second delivery", step(createInitialState(), act("waterDelivery", "harbor")), act("waterDelivery", "harbor"), "Harbor already received a water delivery this week."],
			["second ORS", step(createInitialState(), act("orsSupplies", "ridge")), act("orsSupplies", "ridge"), "Ridge already received oral rehydration supplies this week."],
			["kits", lowKits, act("orsSupplies", "harbor"), "Needs 4 kits, you have 3."],
			["credits", lowCredits, act("repairWater", "harbor"), "Needs 35 credits, you have 34."],
			["report phase", report, act("repairWater", "harbor"), "The week report is open."],
		];
		for (const [label, state, command, reason] of cases) {
			expect(canApplyAction(state, command), label).toEqual({ allowed: false, reason });
			expect(step(state, command), label).toBe(state);
		}
	});

	it("acceptance test 8: no action is allowed after the week report is generated or after the campaign ends", () => {
		const report = step(createInitialState(), endWeek);
		const results = run(Array.from({ length: 16 }, (_, i) => (i % 2 === 0 ? endWeek : cont)));
		expect(results.phase).toBe("results");
		for (const state of [report, results]) {
			for (const kind of KINDS) {
				for (const district of DISTRICTS) expect(step(state, act(kind, district))).toBe(state);
			}
		}
		expect(canApplyAction(results, act("coDesign", "harbor"))).toEqual({ allowed: false, reason: "The campaign is over." });
	});

	it("acceptance test 8: 3,000 seeded random commands never drive credits, kits, or AP below 0", () => {
		let seed = 265;
		const pick = <T>(items: readonly T[]) => {
			seed = (seed * 1103515245 + 12345) % 2147483648;
			return items[Math.floor((seed / 2147483648) * items.length)]!;
		};
		const commands: Command[] = [endWeek, cont, undo, ...KINDS.flatMap((kind) => DISTRICTS.map((d) => act(kind, d)))];
		const refusals = new Set<string>();
		let campaigns = 0;
		let state = createInitialState();
		for (let i = 0; i < 3000; i++) {
			const command = pick(commands);
			if (command.type === "act") {
				const check = canApplyAction(state, command);
				if (!check.allowed) refusals.add(check.reason.replace(/\d+/g, "N"));
			}
			state = step(state, command);
			if (state.phase === "results") {
				campaigns++;
				state = createInitialState();
			}
			expect(state.credits).toBeGreaterThanOrEqual(0);
			expect(state.supplyKits).toBeGreaterThanOrEqual(0);
			expect(state.supplyKits).toBeLessThanOrEqual(15);
			expect(state.actionPoints).toBeGreaterThanOrEqual(0);
			for (const district of DISTRICTS) {
				const d = projectWeek(state).districtResults[district];
				expect(d.effectiveWater).toBeLessThanOrEqual(100);
				expect(d.sanitation).toBeLessThanOrEqual(100);
			}
		}
		expect(campaigns).toBeGreaterThan(0);
		expect(refusals).toContain("No actions remaining this week.");
		expect(refusals).toContain("Needs N credits, you have N.");
		expect(refusals).toContain("Needs N kits, you have N.");
	});

	it("acceptance test 9: continuing from a report grants 16 credits and 3 kits capped at 15, resets AP to 2, and advances exactly once", () => {
		const planned = run([act("repairWater", "harbor"), act("waterDelivery", "market")]);
		expect(resources(planned)).toEqual({ credits: 43, supplyKits: 7, actionPoints: 0 });
		const report = step(planned, endWeek);
		const week2 = step(report, cont);
		expect(week2).toMatchObject({ phase: "planning", week: 2, credits: 59, supplyKits: 10, actionPoints: 2, weeklyActions: [] });
		expect(step(week2, cont)).toBe(week2);
		const capped = run([endWeek, cont], { ...createInitialState(), supplyKits: 13 });
		expect(capped.supplyKits).toBe(15);
		const week3 = run([endWeek, cont], week2);
		expect(week3).toMatchObject({ week: 3, credits: 75, supplyKits: 13 });
	});

	it("acceptance test 9: week 8 grants nothing and moves to results", () => {
		const week8Report = run(Array.from({ length: 15 }, (_, i) => (i % 2 === 0 ? endWeek : cont)));
		expect(week8Report).toMatchObject({ phase: "report", week: 8, credits: 202 });
		const results = step(week8Report, cont);
		expect(results).toMatchObject({ phase: "results", week: 8, credits: 202, supplyKits: 15 });
		expect(step(results, cont)).toBe(results);
	});

	it("acceptance test 11: undo restores the previous within-week state one action at a time", () => {
		const start = createInitialState();
		const one = step(start, act("coDesign", "harbor"));
		const two = step(one, act("repairWater", "harbor"));
		expect(two.districts.harbor.permanentWater).toBe(55);
		const back1 = step(two, undo);
		expect(back1).toEqual(one);
		const back2 = step(back1, undo);
		expect(back2).toEqual(start);
		expect(canUndo(back2)).toEqual({ allowed: false, reason: "Nothing to undo this week." });
		expect(step(back2, undo)).toBe(back2);
		expect(step(back2, act("coDesign", "harbor")).districts.harbor.coDesignDone).toBe(true);
	});

	it("acceptance test 11: undo never crosses End Week or changes a finalized report", () => {
		const report = run([act("repairWater", "harbor"), endWeek]);
		const stored = report.history[0];
		expect(canUndo(report)).toEqual({ allowed: false, reason: "Undo works only during the active week." });
		expect(step(report, undo)).toBe(report);
		const week2 = step(report, cont);
		expect(week2.undoStack).toEqual([]);
		expect(step(week2, undo)).toBe(week2);
		const week2Undone = run([act("orsSupplies", "harbor"), undo], week2);
		expect(week2Undone).toEqual(week2);
		expect(week2Undone.history[0]).toBe(stored);
		expect(week2Undone.districts.harbor.permanentWater).toBe(50);
	});
});
