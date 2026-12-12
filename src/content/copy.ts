import { ACTION_EFFECTS, CAMPAIGN, CASE_MODEL, DISTRICT_IDS, DISTRICT_START } from "../game/config";
import type { ActionKind, Tier } from "../game/types";

const percent = (fraction: number) => `${Math.round(fraction * 1000) / 10}%`;

export const TITLE_PREMISE =
	"After a flood damages a coastal town's water systems, work with residents for eight weeks to prevent cholera, care for people who fall ill, and close the gap between neighborhoods.";

export const ACTION_EXPLANATIONS: Readonly<Record<ActionKind, string>> = {
	repairWater:
		"Fixes damaged pipes and pumps so more households have safe water every week from now on. Safe water prevents new infections.",
	improveSanitation:
		"Builds drainage and latrines that keep sewage out of the water supply, lowering new cases every week from now on.",
	treatmentPoint:
		"Represents access to rehydration and referral for people who fall ill. It lowers untreated cases but does not prevent new infections.",
	waterDelivery:
		"Brings in safe water for this week only. It protects people now, then ends with the week and must be repeated.",
	orsSupplies:
		"Oral rehydration supplies help people recover after infection. They add care for this week only and do not reduce new infections.",
	coDesign:
		"Plan with residents, who are collaborators with expertise about where water and drainage fail. Their knowledge makes the next water or sanitation repair here go further.",
};

export type TutorialStep = Readonly<{ title: string; body: string }>;

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
	{
		title: "Choose a district",
		body: "Harbor, Market, and Ridge entered the flood with different water lines, sanitation, and clinics. Click a district on the map or use the district tabs to see its numbers and its actions.",
	},
	{
		title: "Spend your action points",
		body: `Each week you have ${CAMPAIGN.actionPointsPerWeek} action points. Every action costs ${CAMPAIGN.actionPointCost} action point plus credits, and some also use supply kits. After each of Weeks 1 to ${CAMPAIGN.weeks - 1} you receive ${CAMPAIGN.weeklyCreditGrant} credits and ${CAMPAIGN.weeklyKitGrant} kits, and you can hold at most ${CAMPAIGN.maxKits} kits.`,
	},
	{
		title: "Temporary or permanent",
		body: "Temporary actions, a water delivery or rehydration supplies, help only this week. Permanent actions, such as repairing water or sanitation, keep helping every week after. Treatment and rehydration lower untreated cases but do not prevent new ones.",
	},
	{
		title: "End the week",
		body: `When you are ready, choose End Week. A report shows new and untreated cases in each district and the water gap between them. After ${CAMPAIGN.weeks} weeks you see how the whole town recovered.`,
	},
];

const exposures = DISTRICT_IDS.map((id) => `${DISTRICT_START[id].exposureMultiplier.toFixed(2)} in ${DISTRICT_START[id].name}`).join(", ");

export const MODEL_EXPLAINER: readonly string[] = [
	`Each week, a district's new cases start from its population times a weekly rate of ${percent(CASE_MODEL.weeklyRate)}.`,
	`A district's effective water this week is its permanent water plus any temporary water from this week's delivery, capped at 100%. Safe water lowers new cases by up to ${percent(CASE_MODEL.waterPreventionWeight)}, in proportion to effective water. Sanitation lowers them by up to ${percent(CASE_MODEL.sanitationPreventionWeight)} in the same way.`,
	`New cases are then multiplied by the district's exposure multiplier, which stands for how exposed its location and infrastructure are to floodwater: ${exposures}. A multiplier above 1 raises new cases and one below 1 lowers them. It says nothing about the people who live there.`,
	"The result is rounded to a whole number of new cases.",
	`Treated cases are new cases up to the district's weekly care capacity: its existing clinics, a new treatment point adding ${ACTION_EFFECTS.treatmentPointCapacity}, and this week's rehydration supplies adding ${ACTION_EFFECTS.orsCapacity}. The rest are untreated. Care capacity never changes how many people fall ill.`,
	"Town safe water is the population-weighted average of permanent water, rounded to a whole percent. The water gap is the highest district's permanent water minus the lowest, in percentage points.",
	"Every constant here is invented for gameplay. None is a validated incidence or transmission figure, and the model has no person-to-person spread.",
];

export const TIER_EXPLANATIONS: Readonly<Record<Tier, string>> = {
	equitableRecovery:
		"Every district now has dependable safe water, care is within reach when people fall ill, and residents helped shape the repairs. The town-wide gains reached Harbor, Market, and Ridge instead of hiding a gap.",
	partialStabilization:
		"Health and access to services improved, but some targets are still open. Compare the districts below to see where safe water, care, or work with residents still needs investment.",
	unfinishedRecovery:
		"The town still needs durable investment. The table below shows where water, sanitation, and care stayed limited after the flood. These gaps began with uneven public investment before the flood, and steady repairs planned with residents can close them.",
};

export const REFLECTION_QUESTIONS: readonly string[] = [
	"Which district waited longest for reliable safe water, and what in its starting conditions explains that wait?",
	"When did you choose short-term relief over a permanent repair, and how could residents' knowledge have changed that choice?",
];
