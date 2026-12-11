import type { ActionKind, Comparison, District, DistrictId, TargetId } from "./types";

type DistrictStart = Pick<
	District,
	"name" | "population" | "permanentWater" | "sanitation" | "baseCareCapacity" | "exposureMultiplier"
>;

export const DISTRICT_START: Readonly<Record<DistrictId, DistrictStart>> = {
	harbor: { name: "Harbor", population: 180, permanentWater: 20, sanitation: 25, baseCareCapacity: 0, exposureMultiplier: 1.25 },
	market: { name: "Market", population: 240, permanentWater: 55, sanitation: 45, baseCareCapacity: 2, exposureMultiplier: 1.05 },
	ridge: { name: "Ridge", population: 180, permanentWater: 85, sanitation: 75, baseCareCapacity: 3, exposureMultiplier: 0.9 },
};

export const DISTRICT_IDS = Object.keys(DISTRICT_START) as readonly DistrictId[];

export function mapDistricts<T, U>(
	districts: Readonly<Record<DistrictId, T>>,
	map: (value: T, id: DistrictId) => U,
): Record<DistrictId, U> {
	return {
		harbor: map(districts.harbor, "harbor"),
		market: map(districts.market, "market"),
		ridge: map(districts.ridge, "ridge"),
	};
}

export const CAMPAIGN = {
	weeks: 8,
	startingCredits: 90,
	startingKits: 10,
	maxKits: 15,
	actionPointsPerWeek: 2,
	actionPointCost: 1,
	startingCollaboration: 45,
	maxCollaboration: 100,
	weeklyCreditGrant: 16,
	weeklyKitGrant: 3,
} as const;

export const MAX_PERCENT = 100;

export const clampPercent = (value: number) => Math.min(MAX_PERCENT, Math.max(0, value));

export const CASE_MODEL = {
	weeklyRate: 0.045,
	waterPreventionWeight: 0.7,
	sanitationPreventionWeight: 0.25,
} as const;

export const ACTION_COSTS = {
	repairWater: { credits: 35, kits: 0 },
	improveSanitation: { credits: 24, kits: 0 },
	treatmentPoint: { credits: 28, kits: 0 },
	waterDelivery: { credits: 12, kits: 3 },
	orsSupplies: { credits: 7, kits: 4 },
	coDesign: { credits: 8, kits: 0 },
} as const satisfies Record<ActionKind, { credits: number; kits: number }>;

export const ACTION_EFFECTS = {
	repairWaterPoints: 30,
	sanitationPoints: 25,
	coDesignBonusPoints: 5,
	treatmentPointCapacity: 6,
	deliveryWaterPoints: 25,
	orsCapacity: 6,
	coDesignCollaboration: 10,
} as const;

export const ENDING_TARGETS: Readonly<Record<TargetId, { threshold: number; comparison: Comparison }>> = {
	townWater: { threshold: 75, comparison: "atLeast" },
	waterGap: { threshold: 20, comparison: "atMost" },
	newCases: { threshold: 11, comparison: "atMost" },
	untreated: { threshold: 3, comparison: "atMost" },
	collaboration: { threshold: 55, comparison: "atLeast" },
};

export const TARGET_IDS = Object.keys(ENDING_TARGETS) as readonly TargetId[];

export const TIER_MIN_TARGETS = {
	equitableRecovery: 5,
	partialStabilization: 3,
} as const;
