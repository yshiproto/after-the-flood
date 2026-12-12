import { describe, expect, it } from "vitest";
import { createInitialState } from "../game/initialState";
import { evaluateEnding } from "../game/scoring";
import { resolveWeek, step } from "../game/simulation";
import type { Command, GameState, TargetId } from "../game/types";

type Finals = Record<TargetId, number>;

const AT_BOUNDARY: Finals = { townWater: 75, waterGap: 20, newCases: 11, untreated: 3, collaboration: 55 };
const ONE_PAST: Finals = { townWater: 74, waterGap: 21, newCases: 12, untreated: 4, collaboration: 54 };

function finalState(finals: Finals): GameState {
	const resolved = resolveWeek(createInitialState());
	const report = resolved.history[0]!;
	return {
		...resolved,
		phase: "results",
		week: 8,
		collaboration: finals.collaboration,
		history: [
			{
				...report,
				week: 8,
				permanentTownWaterPercent: finals.townWater,
				waterGapPoints: finals.waterGap,
				townNewCases: finals.newCases,
				townUntreated: finals.untreated,
			},
		],
	};
}

describe("scoring", () => {
	it("acceptance test 10: every target passes exactly at its boundary, giving Equitable Recovery", () => {
		const ending = evaluateEnding(finalState(AT_BOUNDARY));
		expect(ending).toEqual({
			tier: "equitableRecovery",
			met: 5,
			targets: [
				{ id: "townWater", value: 75, threshold: 75, comparison: "atLeast", passed: true },
				{ id: "waterGap", value: 20, threshold: 20, comparison: "atMost", passed: true },
				{ id: "newCases", value: 11, threshold: 11, comparison: "atMost", passed: true },
				{ id: "untreated", value: 3, threshold: 3, comparison: "atMost", passed: true },
				{ id: "collaboration", value: 55, threshold: 55, comparison: "atLeast", passed: true },
			],
		});
	});

	for (const id of Object.keys(AT_BOUNDARY) as TargetId[]) {
		it(`acceptance test 10: ${id} fails one step past its boundary at ${ONE_PAST[id]}, giving Partial Stabilization`, () => {
			const ending = evaluateEnding(finalState({ ...AT_BOUNDARY, [id]: ONE_PAST[id] }));
			const failed = ending.targets.filter((t) => !t.passed);
			expect(failed).toEqual([expect.objectContaining({ id, value: ONE_PAST[id], passed: false })]);
			expect(ending).toMatchObject({ tier: "partialStabilization", met: 4 });
		});
	}

	it("acceptance test 10: 3 targets met is Partial Stabilization, 2 or fewer is Unfinished Recovery", () => {
		const threeMet = finalState({ ...AT_BOUNDARY, townWater: 74, waterGap: 21 });
		expect(evaluateEnding(threeMet)).toMatchObject({ tier: "partialStabilization", met: 3 });
		const twoMet = finalState({ ...AT_BOUNDARY, townWater: 74, waterGap: 21, newCases: 12 });
		expect(evaluateEnding(twoMet)).toMatchObject({ tier: "unfinishedRecovery", met: 2 });
		expect(evaluateEnding(finalState(ONE_PAST))).toMatchObject({ tier: "unfinishedRecovery", met: 0 });
	});

	it("acceptance test 10: week 8 always routes to results, whatever was played", () => {
		const weekCommands: Command[][] = [
			[],
			[{ type: "act", kind: "repairWater", district: "harbor" }],
			[{ type: "act", kind: "waterDelivery", district: "ridge" }, { type: "act", kind: "orsSupplies", district: "market" }],
			[{ type: "act", kind: "coDesign", district: "market" }, { type: "undo" }],
		];
		for (const [variant, commands] of weekCommands.entries()) {
			let state = createInitialState();
			for (let week = 1; week <= 8; week++) {
				expect(state.phase, `variant ${variant} week ${week}`).toBe("planning");
				state = [...commands, { type: "endWeek" } as const].reduce(step, state);
				state = step(state, { type: "continue" });
			}
			expect(state).toMatchObject({ phase: "results", week: 8 });
			expect(state.history.map((r) => r.week)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		}
	});

	it("the ending scores the final week's report, not an earlier one", () => {
		const state = finalState(AT_BOUNDARY);
		const earlier = { ...state.history[0]!, week: 7, townNewCases: 30 };
		expect(evaluateEnding({ ...state, history: [earlier, ...state.history] })).toMatchObject({ tier: "equitableRecovery", met: 5 });
	});
});
