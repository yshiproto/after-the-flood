import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACTIONS } from "../game/actions";
import { createInitialState } from "../game/initialState";
import { ACTION_NOTES, BEATS, OPENING, QUIET_WEEK_NOTE, weekNote } from "../game/narrative";
import { step } from "../game/simulation";
import type { ActionKind, Command } from "../game/types";

const PRD = readFileSync(new URL("../../docs/PRD.md", import.meta.url), "utf8");
const readRoute = (name: string): readonly Command[] =>
	JSON.parse(readFileSync(new URL(`../../routes/${name}.json`, import.meta.url), "utf8")) as Command[];
const KINDS = Object.keys(ACTIONS) as readonly ActionKind[];

describe("narrative beats", () => {
	it("returns the PRD section 6.5 opening and the Week 2, 4, and 6 beats verbatim", () => {
		expect(OPENING).toBe(
			"A storm has damaged the town's water systems. Different neighborhoods entered the flood with different levels of protection. You have eight weeks and limited resources.",
		);
		expect(weekNote({ week: 2, actionsTaken: [] })).toBe(
			"Short-term supplies are vital, but repeated deliveries cannot replace reliable infrastructure.",
		);
		expect(weekNote({ week: 4, actionsTaken: [] })).toBe(
			"Neighborhood representatives ask to be involved in where repairs and treatment points are placed.",
		);
		expect(weekNote({ week: 6, actionsTaken: [] })).toBe(
			"Town-wide averages can hide who is still without clean water. Check the neighborhood comparison.",
		);
	});

	it("quotes each beat exactly as docs/PRD.md writes it", () => {
		for (const line of [OPENING, ...Object.values(BEATS)]) expect(PRD).toContain(`"${line}"`);
	});

	it("keeps the beat in Weeks 2, 4, and 6 whatever the player did", () => {
		const actionsTaken = [{ kind: "coDesign", district: "market" }] as const;
		expect(weekNote({ week: 4, actionsTaken })).toBe(BEATS[4]);
	});
});

describe("weekly notes", () => {
	it("gives every week of the reference route a note", () => {
		let state = createInitialState();
		for (const command of readRoute("reference")) state = step(state, command);
		expect(state.history.map((report) => report.week)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		for (const report of state.history) expect(weekNote(report).length).toBeGreaterThan(0);
	});

	it.each(KINDS)("explains a week where the only action was %s", (kind) => {
		expect(weekNote({ week: 3, actionsTaken: [{ kind, district: "harbor" }] })).toBe(ACTION_NOTES[kind]);
	});

	it("explains each distinct action once, in the order taken", () => {
		const actionsTaken = [
			{ kind: "waterDelivery", district: "harbor" },
			{ kind: "orsSupplies", district: "market" },
			{ kind: "waterDelivery", district: "ridge" },
		] as const;
		expect(weekNote({ week: 7, actionsTaken })).toBe(`${ACTION_NOTES.waterDelivery} ${ACTION_NOTES.orsSupplies}`);
	});

	it("explains a week with no actions", () => {
		expect(weekNote({ week: 8, actionsTaken: [] })).toBe(QUIET_WEEK_NOTE);
	});

	it("says rehydration and treatment points lower untreated cases, not new infections", () => {
		expect(ACTION_NOTES.orsSupplies).toMatch(/do not reduce new infections/);
		expect(ACTION_NOTES.treatmentPoint).toMatch(/not new infections/);
	});
});
