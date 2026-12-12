import { ACTION_COSTS, DISTRICT_IDS, DISTRICT_START } from "./config";
import type { ActionKind, Tier, WeekReport } from "./types";

export const OPENING =
	"A storm has damaged the town's water systems. Different neighborhoods entered the flood with different levels of protection. You have eight weeks and limited resources.";

export const BEATS: Readonly<Record<number, string>> = {
	2: "Short-term supplies are vital, but repeated deliveries cannot replace reliable infrastructure.",
	4: "Neighborhood representatives ask to be involved in where repairs and treatment points are placed.",
	6: "Town-wide averages can hide who is still without clean water. Check the neighborhood comparison.",
};

export const ACTION_NOTES: Readonly<Record<ActionKind, string>> = {
	repairWater:
		"Repaired pipes and pumps keep protecting a district every week from now on. Safe water is the strongest way to prevent new infections.",
	improveSanitation:
		"Sanitation keeps sewage away from homes and water sources, so it lowers new cases in every week that follows.",
	treatmentPoint:
		"A treatment point gives people access to rehydration and referral after they fall ill. It lowers untreated cases, not new infections.",
	waterDelivery:
		"Delivered water protected the district only this week. Next week it is back to its permanent supply unless the delivery is repeated.",
	orsSupplies:
		"Oral rehydration supplies helped people recover this week. They lower untreated cases but do not reduce new infections.",
	coDesign:
		"Residents know where water lines fail and where people collect water. Planning with them as collaborators makes the next repair in their district go further.",
};

const QUIET_WEEK = "No new actions this week.";
const STARTING_CONDITIONS = "Each district's numbers still come from the water, sanitation, and clinics it started with.";
const TEMPORARY_HELP = "Deliveries and rehydration supplies help only in the week they are given.";

const listNames = (names: readonly string[]) =>
	names.length <= 2 ? names.join(" and ") : `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;

function quietWeekNote(report: Pick<WeekReport, "districtResults">): string {
	const improved = DISTRICT_IDS.filter((id) => {
		const result = report.districtResults[id];
		const start = DISTRICT_START[id];
		return (
			result.permanentWater > start.permanentWater ||
			result.sanitation > start.sanitation ||
			result.careCapacity > start.baseCareCapacity
		);
	}).map((id) => DISTRICT_START[id].name);
	const lasting =
		improved.length > 0
			? `Permanent improvements made earlier in ${listNames(improved)} still help there every week.`
			: STARTING_CONDITIONS;
	return `${QUIET_WEEK} ${lasting} ${TEMPORARY_HELP}`;
}

export function weekNotes(report: Pick<WeekReport, "week" | "actionsTaken" | "districtResults">): readonly string[] {
	const kinds = [...new Set(report.actionsTaken.map((action) => action.kind))];
	const note = kinds.length > 0 ? kinds.map((kind) => ACTION_NOTES[kind]).join(" ") : quietWeekNote(report);
	const beat = BEATS[report.week];
	return beat ? [beat, note] : [note];
}

export function unspentCreditsNote(tier: Tier, credits: number): string | undefined {
	const repairs = Math.floor(credits / ACTION_COSTS.repairWater.credits);
	if (tier === "equitableRecovery" || repairs === 0) return undefined;
	const enough = repairs === 1 ? "one more water repair" : `${repairs} more water repairs`;
	return `You finished with ${credits} credits unspent, enough for ${enough}. Permanent repairs made early keep protecting people in every week that follows.`;
}
