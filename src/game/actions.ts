import { ACTION_COSTS, ACTION_EFFECTS, CAMPAIGN, MAX_PERCENT, clampPercent } from "./config";
import type { Action, ActionKind, Check, District, GameState, Phase } from "./types";

export type Durability = "permanent" | "temporary";

export type ActionSpec = Readonly<{
	credits: number;
	kits: number;
	durability: Durability;
	limit: (state: GameState, district: District) => string | undefined;
	apply: (state: GameState, district: District) => GameState;
}>;

type PermanentField = "permanentWater" | "sanitation";

const withDistrict = (state: GameState, district: District): GameState => ({
	...state,
	districts: { ...state.districts, [district.id]: district },
});

const improve = (district: District, field: PermanentField, points: number): District => ({
	...district,
	[field]: clampPercent(
		district[field] + points + (district.coDesignBonusPending ? ACTION_EFFECTS.coDesignBonusPoints : 0),
	),
	coDesignBonusPending: false,
});

const takenThisWeek = (state: GameState, kind: ActionKind, district: District) =>
	state.weeklyActions.some((action) => action.kind === kind && action.district === district.id);

export const ACTIONS: Readonly<Record<ActionKind, ActionSpec>> = {
	repairWater: {
		...ACTION_COSTS.repairWater,
		durability: "permanent",
		limit: (_, d) => (d.permanentWater >= MAX_PERCENT ? `${d.name} safe water is already at 100%.` : undefined),
		apply: (state, d) => withDistrict(state, improve(d, "permanentWater", ACTION_EFFECTS.repairWaterPoints)),
	},
	improveSanitation: {
		...ACTION_COSTS.improveSanitation,
		durability: "permanent",
		limit: (_, d) => (d.sanitation >= MAX_PERCENT ? `${d.name} sanitation is already at 100%.` : undefined),
		apply: (state, d) => withDistrict(state, improve(d, "sanitation", ACTION_EFFECTS.sanitationPoints)),
	},
	treatmentPoint: {
		...ACTION_COSTS.treatmentPoint,
		durability: "permanent",
		limit: (_, d) => (d.treatmentPointBuilt ? `${d.name} already has a new treatment point.` : undefined),
		apply: (state, d) =>
			withDistrict(state, {
				...d,
				newTreatmentCapacity: d.newTreatmentCapacity + ACTION_EFFECTS.treatmentPointCapacity,
				treatmentPointBuilt: true,
			}),
	},
	waterDelivery: {
		...ACTION_COSTS.waterDelivery,
		durability: "temporary",
		limit: (state, d) =>
			takenThisWeek(state, "waterDelivery", d) ? `${d.name} already received a water delivery this week.` : undefined,
		apply: (state, d) => withDistrict(state, { ...d, temporaryWater: ACTION_EFFECTS.deliveryWaterPoints }),
	},
	orsSupplies: {
		...ACTION_COSTS.orsSupplies,
		durability: "temporary",
		limit: (state, d) =>
			takenThisWeek(state, "orsSupplies", d)
				? `${d.name} already received oral rehydration supplies this week.`
				: undefined,
		apply: (state, d) => withDistrict(state, { ...d, temporaryORSCapacity: ACTION_EFFECTS.orsCapacity }),
	},
	coDesign: {
		...ACTION_COSTS.coDesign,
		durability: "permanent",
		limit: (_, d) => (d.coDesignDone ? `Co-design with ${d.name} residents already happened this campaign.` : undefined),
		apply: (state, d) => ({
			...withDistrict(state, { ...d, coDesignDone: true, coDesignBonusPending: true }),
			collaboration: Math.min(CAMPAIGN.maxCollaboration, state.collaboration + ACTION_EFFECTS.coDesignCollaboration),
		}),
	},
};

const CLOSED_PHASE_REASON: Readonly<Record<Exclude<Phase, "planning">, string>> = {
	report: "The week report is open.",
	results: "The campaign is over.",
};

const ALLOWED: Check = { allowed: true };
const refuse = (reason: string): Check => ({ allowed: false, reason });

export function canApplyAction(state: GameState, action: Action): Check {
	if (state.phase !== "planning") return refuse(CLOSED_PHASE_REASON[state.phase]);
	if (state.actionPoints < CAMPAIGN.actionPointCost) return refuse("No actions remaining this week.");
	const spec = ACTIONS[action.kind];
	const limit = spec.limit(state, state.districts[action.district]);
	if (limit) return refuse(limit);
	if (state.credits < spec.credits) return refuse(`Needs ${spec.credits} credits, you have ${state.credits}.`);
	if (state.supplyKits < spec.kits) return refuse(`Needs ${spec.kits} kits, you have ${state.supplyKits}.`);
	return ALLOWED;
}

export function applyAction(state: GameState, action: Action): GameState {
	if (!canApplyAction(state, action).allowed) return state;
	const spec = ACTIONS[action.kind];
	const { undoStack, ...snapshot } = state;
	const paid: GameState = {
		...state,
		credits: state.credits - spec.credits,
		supplyKits: state.supplyKits - spec.kits,
		actionPoints: state.actionPoints - CAMPAIGN.actionPointCost,
		weeklyActions: [...state.weeklyActions, { kind: action.kind, district: action.district }],
		undoStack: [...undoStack, snapshot],
	};
	return spec.apply(paid, paid.districts[action.district]);
}

export function canUndo(state: GameState): Check {
	if (state.phase !== "planning") return refuse("Undo works only during the active week.");
	if (state.undoStack.length === 0) return refuse("Nothing to undo this week.");
	return ALLOWED;
}

export function undo(state: GameState): GameState {
	const previous = state.undoStack.at(-1);
	if (!previous || !canUndo(state).allowed) return state;
	return { ...previous, undoStack: state.undoStack.slice(0, -1) };
}
