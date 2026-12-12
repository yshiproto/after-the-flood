import type { ActionKind, WeekReport } from "./types";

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

export const QUIET_WEEK_NOTE =
	"No new actions this week. Permanent repairs from earlier weeks still protect each district, while deliveries and rehydration supplies have ended.";

export function weekNote(report: Pick<WeekReport, "week" | "actionsTaken">): string {
	const beat = BEATS[report.week];
	if (beat) return beat;
	const kinds = [...new Set(report.actionsTaken.map((action) => action.kind))];
	return kinds.length > 0 ? kinds.map((kind) => ACTION_NOTES[kind]).join(" ") : QUIET_WEEK_NOTE;
}
