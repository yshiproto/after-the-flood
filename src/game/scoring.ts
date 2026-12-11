import { ENDING_TARGETS, TARGET_IDS, TIER_MIN_TARGETS } from "./config";
import type { Comparison, Ending, GameState, TargetId, Tier } from "./types";

const PASSES: Readonly<Record<Comparison, (value: number, threshold: number) => boolean>> = {
	atLeast: (value, threshold) => value >= threshold,
	atMost: (value, threshold) => value <= threshold,
};

export function evaluateEnding(state: GameState): Ending {
	const finalWeek = state.history.at(-1);
	if (!finalWeek) throw new Error("evaluateEnding needs at least one resolved week");
	const values: Readonly<Record<TargetId, number>> = {
		townWater: finalWeek.permanentTownWaterPercent,
		waterGap: finalWeek.waterGapPoints,
		newCases: finalWeek.townNewCases,
		untreated: finalWeek.townUntreated,
		collaboration: state.collaboration,
	};
	const targets = TARGET_IDS.map((id) => {
		const { threshold, comparison } = ENDING_TARGETS[id];
		const value = values[id];
		return { id, value, threshold, comparison, passed: PASSES[comparison](value, threshold) };
	});
	const met = targets.filter((target) => target.passed).length;
	const tier: Tier =
		met >= TIER_MIN_TARGETS.equitableRecovery
			? "equitableRecovery"
			: met >= TIER_MIN_TARGETS.partialStabilization
				? "partialStabilization"
				: "unfinishedRecovery";
	return { tier, met, targets };
}
