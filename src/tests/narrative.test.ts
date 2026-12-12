import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACTIONS } from "../game/actions";
import { createInitialState } from "../game/initialState";
import { ACTION_NOTES, BEATS, OPENING, unspentCreditsNote, weekNotes } from "../game/narrative";
import { evaluateEnding } from "../game/scoring";
import { step } from "../game/simulation";
import type { ActionKind, Command, GameState, WeekReport } from "../game/types";

const PRD = readFileSync(new URL("../../docs/PRD.md", import.meta.url), "utf8");
const readRoute = (name: string): readonly Command[] =>
	JSON.parse(readFileSync(new URL(`../../routes/${name}.json`, import.meta.url), "utf8")) as Command[];
const KINDS = Object.keys(ACTIONS) as readonly ActionKind[];

const play = (commands: readonly Command[]): GameState => commands.reduce(step, createInitialState());

const reportsOf = (route: string): readonly WeekReport[] => play(readRoute(route)).history;

const week = (reports: readonly WeekReport[], number: number): WeekReport => {
	const report = reports.find((candidate) => candidate.week === number);
	if (!report) throw new Error(`No report for Week ${number}`);
	return report;
};

const firstWeekWith = (kind: ActionKind): WeekReport => {
	const report = play([{ type: "act", kind, district: "harbor" }, { type: "endWeek" }]).history[0];
	if (!report) throw new Error("Week 1 did not resolve");
	return report;
};

describe("narrative beats", () => {
	it("returns the PRD section 6.5 opening and the Week 2, 4, and 6 beats verbatim", () => {
		const reports = reportsOf("do-nothing");
		expect(OPENING).toBe(
			"A storm has damaged the town's water systems. Different neighborhoods entered the flood with different levels of protection. You have eight weeks and limited resources.",
		);
		expect(weekNotes(week(reports, 2))[0]).toBe(
			"Short-term supplies are vital, but repeated deliveries cannot replace reliable infrastructure.",
		);
		expect(weekNotes(week(reports, 4))[0]).toBe(
			"Neighborhood representatives ask to be involved in where repairs and treatment points are placed.",
		);
		expect(weekNotes(week(reports, 6))[0]).toBe(
			"Town-wide averages can hide who is still without clean water. Check the neighborhood comparison.",
		);
	});

	it("quotes each beat exactly as docs/PRD.md writes it", () => {
		for (const line of [OPENING, ...Object.values(BEATS)]) expect(PRD).toContain(`"${line}"`);
	});

	it("shows the beat and the action note together in a beat week with actions", () => {
		const report = week(reportsOf("reference"), 2);
		expect(weekNotes(report)).toEqual([BEATS[2], `${ACTION_NOTES.repairWater} ${ACTION_NOTES.coDesign}`]);
	});
});

describe("weekly notes", () => {
	it("gives every week of the reference route a note", () => {
		const reports = reportsOf("reference");
		expect(reports.map((report) => report.week)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		for (const report of reports) expect(weekNotes(report).at(-1)?.length).toBeGreaterThan(0);
	});

	it.each(KINDS)("explains a week where the only action was %s", (kind) => {
		expect(weekNotes(firstWeekWith(kind))).toEqual([ACTION_NOTES[kind]]);
	});

	it("explains each distinct action once, in the order taken", () => {
		const report = play([
			{ type: "act", kind: "waterDelivery", district: "harbor" },
			{ type: "act", kind: "orsSupplies", district: "market" },
			{ type: "endWeek" },
		]).history[0];
		if (!report) throw new Error("Week 1 did not resolve");
		expect(weekNotes(report)).toEqual([`${ACTION_NOTES.waterDelivery} ${ACTION_NOTES.orsSupplies}`]);
	});

	it("credits no earlier repairs in a quiet first week", () => {
		const [note] = weekNotes(week(reportsOf("do-nothing"), 1));
		expect(note).toMatch(/^No new actions this week\./);
		expect(note).toMatch(/started with/);
		expect(note).not.toMatch(/Permanent improvements|Harbor|Market|Ridge/);
	});

	it("credits no earlier repairs in a late quiet week when nothing was ever done", () => {
		const note = weekNotes(week(reportsOf("do-nothing"), 8)).at(-1);
		expect(note).toMatch(/started with/);
		expect(note).not.toMatch(/Permanent improvements/);
	});

	it("names only the districts with earlier permanent improvements in a quiet week", () => {
		const note = weekNotes(week(reportsOf("reference"), 3)).at(-1);
		expect(note).toMatch(/Permanent improvements made earlier in Harbor still help there every week\./);
		expect(note).not.toMatch(/Market|Ridge/);
	});

	it("says rehydration and treatment points lower untreated cases, not new infections", () => {
		expect(ACTION_NOTES.orsSupplies).toMatch(/do not reduce new infections/);
		expect(ACTION_NOTES.treatmentPoint).toMatch(/not new infections/);
	});
});

describe("unspent credits note", () => {
	it("names the unspent credits when an unfinished run ends with money left", () => {
		const state = play(readRoute("do-nothing"));
		expect(evaluateEnding(state).tier).toBe("unfinishedRecovery");
		expect(unspentCreditsNote(evaluateEnding(state).tier, state.credits)).toBe(
			"You finished with 202 credits unspent, enough for 5 more water repairs. Permanent repairs made early keep protecting people in every week that follows.",
		);
	});

	it("stays silent after an equitable recovery or when no water repair is affordable", () => {
		const state = play(readRoute("reference"));
		expect(evaluateEnding(state).tier).toBe("equitableRecovery");
		expect(unspentCreditsNote("equitableRecovery", state.credits)).toBeUndefined();
		expect(unspentCreditsNote("unfinishedRecovery", 34)).toBeUndefined();
	});

	it("counts a single affordable repair in the singular", () => {
		expect(unspentCreditsNote("partialStabilization", 35)).toMatch(/enough for one more water repair\./);
	});
});
