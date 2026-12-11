export type DistrictId = "harbor" | "market" | "ridge";

export type ActionKind =
	| "repairWater"
	| "improveSanitation"
	| "treatmentPoint"
	| "waterDelivery"
	| "orsSupplies"
	| "coDesign";

export type Action = Readonly<{ kind: ActionKind; district: DistrictId }>;

export type Command =
	| Readonly<{ type: "act"; kind: ActionKind; district: DistrictId }>
	| Readonly<{ type: "undo" }>
	| Readonly<{ type: "endWeek" }>
	| Readonly<{ type: "continue" }>
	| Readonly<{ type: "reset" }>;

export type Phase = "planning" | "report" | "results";

export type District = Readonly<{
	id: DistrictId;
	name: string;
	population: number;
	permanentWater: number;
	sanitation: number;
	baseCareCapacity: number;
	newTreatmentCapacity: number;
	exposureMultiplier: number;
	temporaryWater: number;
	temporaryORSCapacity: number;
	treatmentPointBuilt: boolean;
	coDesignDone: boolean;
	coDesignBonusPending: boolean;
}>;

export type DistrictResult = Readonly<{
	id: DistrictId;
	permanentWater: number;
	effectiveWater: number;
	sanitation: number;
	careCapacity: number;
	newCases: number;
	treated: number;
	untreated: number;
}>;

export type WeekProjection = Readonly<{
	districtResults: Readonly<Record<DistrictId, DistrictResult>>;
	townNewCases: number;
	townUntreated: number;
	permanentTownWaterPercent: number;
	waterGapPoints: number;
}>;

export type WeekReport = WeekProjection &
	Readonly<{
		week: number;
		actionsTaken: readonly Action[];
	}>;

export type GameState = Readonly<{
	phase: Phase;
	week: number;
	credits: number;
	supplyKits: number;
	actionPoints: number;
	collaboration: number;
	districts: Readonly<Record<DistrictId, District>>;
	weeklyActions: readonly Action[];
	history: readonly WeekReport[];
	cumulativeUntreated: number;
	undoStack: readonly Snapshot[];
	saveVersion: 1;
}>;

export type Snapshot = Omit<GameState, "undoStack">;

export type Check = Readonly<{ allowed: true; reason?: undefined }> | Readonly<{ allowed: false; reason: string }>;

export type TargetId = "townWater" | "waterGap" | "newCases" | "untreated" | "collaboration";

export type Comparison = "atLeast" | "atMost";

export type Target = Readonly<{
	id: TargetId;
	value: number;
	threshold: number;
	comparison: Comparison;
	passed: boolean;
}>;

export type Tier = "equitableRecovery" | "partialStabilization" | "unfinishedRecovery";

export type Ending = Readonly<{
	tier: Tier;
	met: number;
	targets: readonly Target[];
}>;
