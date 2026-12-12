import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../game/initialState";
import { step } from "../game/simulation";
import { SAVE_KEY, isResumable, loadSave, parseSave, saveGame } from "../game/storage";
import type { Command, GameState, Snapshot } from "../game/types";

type Mutable<T> = { -readonly [K in keyof T]: Mutable<T[K]> };

const ROUTE = JSON.parse(readFileSync(new URL("../../routes/reference.json", import.meta.url), "utf8")) as Command[];
const STATES = ROUTE.reduce<GameState[]>((states, command) => [...states, step(states.at(-1)!, command)], [
	createInitialState(),
]);

function find(predicate: (state: GameState) => boolean): GameState {
	const state = STATES.find(predicate);
	if (!state) throw new Error("the reference route never reaches this state");
	return state;
}

const WEEK_3_ONE_ACTION = step(
	find((s) => s.phase === "planning" && s.week === 3),
	{ type: "act", kind: "coDesign", district: "harbor" },
);
const WEEK_2_REPORT = find((s) => s.phase === "report" && s.week === 2);
const RESULTS = find((s) => s.phase === "results");

function tamper(state: GameState, change: (save: Mutable<GameState>) => void): string {
	const save = structuredClone(state) as Mutable<GameState>;
	change(save);
	return JSON.stringify(save);
}

function rejection(raw: string): string {
	const parsed = parseSave(raw);
	if (parsed.ok) throw new Error("expected the save to be rejected");
	return parsed.error;
}

describe("parseSave round trips", () => {
	it.each([
		["planning in Week 1", createInitialState()],
		["planning in Week 3 after one action", WEEK_3_ONE_ACTION],
		["the Week 2 report", WEEK_2_REPORT],
		["results", RESULTS],
	])("acceptance test 12: restores %s exactly", (_, state) => {
		expect(parseSave(JSON.stringify(state))).toEqual({ ok: true, state });
	});

	it("a restored Week 3 save undoes to the start of Week 3", () => {
		const parsed = parseSave(JSON.stringify(WEEK_3_ONE_ACTION));
		if (!parsed.ok) throw new Error(parsed.error);
		const { undoStack, ...start } = step(parsed.state, { type: "undo" });
		expect(undoStack).toEqual([]);
		expect(start).toEqual(WEEK_3_ONE_ACTION.undoStack[0]);
	});

	it("a restored report continues to the same next week as an unbroken run", () => {
		const parsed = parseSave(JSON.stringify(WEEK_2_REPORT));
		if (!parsed.ok) throw new Error(parsed.error);
		expect(step(parsed.state, { type: "continue" })).toEqual(step(WEEK_2_REPORT, { type: "continue" }));
	});
});

describe("parseSave rejects", () => {
	it.each([
		["truncated JSON", '{"broken"', /not valid JSON/],
		["an empty string", "", /not valid JSON/],
		["a JSON array", "[]", /^save must be an object/],
		["null", "null", /^save must be an object/],
	])("%s", (_, raw, error) => {
		expect(rejection(raw)).toMatch(error);
	});

	it.each<[string, GameState, (save: Mutable<GameState>) => void, RegExp]>([
		["saveVersion 2", WEEK_3_ONE_ACTION, (s) => ((s as { saveVersion: unknown }).saveVersion = 2), /^save\.saveVersion/],
		["saveVersion as a string", WEEK_3_ONE_ACTION, (s) => ((s as { saveVersion: unknown }).saveVersion = "1"), /^save\.saveVersion/],
		["a missing saveVersion", WEEK_3_ONE_ACTION, (s) => delete (s as { saveVersion?: unknown }).saveVersion, /^save\.saveVersion/],
		["a district id that differs from its key", WEEK_3_ONE_ACTION, (s) => (s.districts.harbor.id = "market"), /^save\.districts\.harbor\.id/],
		["a planning save whose history is not week - 1 long", WEEK_3_ONE_ACTION, (s) => s.history.pop(), /^save\.history must hold 2 reports in planning/],
		["a report save whose history is not week long", WEEK_2_REPORT, (s) => s.history.pop(), /^save\.history must hold 2 reports in report/],
		["a report save whose last report is another week", WEEK_2_REPORT, (s) => (s.week = 3), /^save\.history must hold 3 reports in report/],
		["results before Week 8", WEEK_2_REPORT, (s) => (s.phase = "results"), /^save\.phase results requires week 8/],
		["Week 0", createInitialState(), (s) => (s.week = 0), /^save\.week must be within 1 to 8/],
		["Week 9", RESULTS, (s) => (s.week = 9), /^save\.week must be within 1 to 8/],
		["3 AP", createInitialState(), (s) => (s.actionPoints = 3), /^save\.actionPoints must be within 0 to 2/],
		["negative AP", createInitialState(), (s) => (s.actionPoints = -1), /^save\.actionPoints must be within 0 to 2/],
		["negative credits", createInitialState(), (s) => (s.credits = -1), /^save\.credits must be within 0/],
		["fractional credits", createInitialState(), (s) => (s.credits = 1.5), /^save\.credits must be an integer/],
		["credits as a string", createInitialState(), (s) => ((s as { credits: unknown }).credits = "90"), /^save\.credits must be an integer/],
		["16 kits", createInitialState(), (s) => (s.supplyKits = 16), /^save\.supplyKits must be within 0 to 15/],
		["negative kits", createInitialState(), (s) => (s.supplyKits = -1), /^save\.supplyKits must be within 0 to 15/],
		["water above 100%", createInitialState(), (s) => (s.districts.ridge.permanentWater = 101), /^save\.districts\.ridge\.permanentWater must be within 0 to 100/],
		["negative sanitation", createInitialState(), (s) => (s.districts.harbor.sanitation = -1), /^save\.districts\.harbor\.sanitation must be within 0 to 100/],
		["a report percentage above 100", WEEK_2_REPORT, (s) => (s.history[0]!.permanentTownWaterPercent = 101), /^save\.history\[0\]\.permanentTownWaterPercent/],
		["collaboration above 100", createInitialState(), (s) => (s.collaboration = 101), /^save\.collaboration must be within 0 to 100/],
		["a treatment point with no capacity", createInitialState(), (s) => (s.districts.harbor.treatmentPointBuilt = true), /^save\.districts\.harbor\.newTreatmentCapacity must be 6/],
		["treatment capacity without a treatment point", createInitialState(), (s) => (s.districts.harbor.newTreatmentCapacity = 6), /^save\.districts\.harbor\.newTreatmentCapacity must be 0/],
		["a pending co-design bonus without co-design", createInitialState(), (s) => (s.districts.market.coDesignBonusPending = true), /^save\.districts\.market\.coDesignBonusPending requires coDesignDone/],
		["an undo stack in a report", WEEK_2_REPORT, (s) => s.undoStack.push(structuredClone(WEEK_3_ONE_ACTION.undoStack[0]!) as Mutable<Snapshot>), /^save\.undoStack/],
		["a report whose actions disagree with the AP spent", WEEK_2_REPORT, (s) => (s.actionPoints = 2), /^save\.weeklyActions must account for the 0 AP spent/],
		["a planning save whose actions disagree with the AP spent", WEEK_3_ONE_ACTION, (s) => (s.actionPoints = 2), /^save\.weeklyActions must account for the 0 AP spent/],
		["a report whose actions differ from its last report", WEEK_2_REPORT, (s) => (s.weeklyActions = s.weeklyActions.map((a) => ({ ...a, district: "ridge" }))), /^save\.weeklyActions must match the last report/],
		["a planning save with a missing undo snapshot", WEEK_3_ONE_ACTION, (s) => s.undoStack.pop(), /^save\.undoStack must hold one snapshot per action/],
		["an undo snapshot from another week", WEEK_3_ONE_ACTION, (s) => (s.undoStack[0]!.week = 2), /^save\.undoStack\[0\]/],
		["an unknown action kind", WEEK_3_ONE_ACTION, (s) => ((s.weeklyActions[0] as { kind: unknown }).kind = "bribe"), /^save\.weeklyActions\[0\]\.kind/],
		["a changed district constant", createInitialState(), (s) => (s.districts.ridge.population = 1), /^save\.districts\.ridge\.population/],
		["cumulative untreated cases that disagree with history", WEEK_2_REPORT, (s) => (s.cumulativeUntreated += 1), /^save\.cumulativeUntreated/],
		["an unknown phase", createInitialState(), (s) => ((s as { phase: unknown }).phase = "paused"), /^save\.phase must be one of/],
	])("%s", (_, state, change, error) => {
		expect(rejection(tamper(state, change))).toMatch(error);
	});
});

describe("isResumable", () => {
	const WEEK_1_ONE_ACTION = step(createInitialState(), { type: "act", kind: "repairWater", district: "harbor" });

	it.each([
		["the Week 1 start", createInitialState(), false],
		["Week 1 after an action and its undo", step(WEEK_1_ONE_ACTION, { type: "undo" }), false],
		["Week 1 after one action", WEEK_1_ONE_ACTION, true],
		["planning in Week 3 after one action", WEEK_3_ONE_ACTION, true],
		["the Week 2 report", WEEK_2_REPORT, true],
		["results", RESULTS, true],
	])("%s is %s", (_, state, resumable) => {
		expect(isResumable(state)).toBe(resumable);
	});
});

describe("saveGame and loadSave", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("writes after-the-flood-save-v1 and reads it back", () => {
		const store = new Map<string, string>();
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => store.get(key) ?? null,
			setItem: (key: string, value: string) => store.set(key, value),
		});
		expect(loadSave()).toBeNull();
		saveGame(WEEK_3_ONE_ACTION);
		expect([...store.keys()]).toEqual([SAVE_KEY]);
		expect(SAVE_KEY).toBe("after-the-flood-save-v1");
		expect(parseSave(loadSave()!)).toEqual({ ok: true, state: WEEK_3_ONE_ACTION });
	});

	it("keeps the campaign playable when storage refuses reads and writes", () => {
		vi.stubGlobal("localStorage", {
			getItem: () => {
				throw new DOMException("denied", "SecurityError");
			},
			setItem: () => {
				throw new DOMException("full", "QuotaExceededError");
			},
		});
		expect(loadSave()).toBeNull();
		expect(() => saveGame(RESULTS)).not.toThrow();
	});

	it("the Week 8 save stays under 64 KB", () => {
		expect(JSON.stringify(RESULTS).length).toBeLessThan(64 * 1024);
	});
});
