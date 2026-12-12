import { applyAction, undo } from "./actions";
import { CAMPAIGN, CASE_MODEL, DISTRICT_IDS, clampPercent, mapDistricts } from "./config";
import { createInitialState } from "./initialState";
import type { Command, District, DistrictResult, GameState, WeekProjection, WeekReport } from "./types";

function projectDistrict(district: District): DistrictResult {
	const effectiveWater = clampPercent(district.permanentWater + district.temporaryWater);
	const preventionFactor =
		(1 - (CASE_MODEL.waterPreventionWeight * effectiveWater) / 100) *
		(1 - (CASE_MODEL.sanitationPreventionWeight * district.sanitation) / 100);
	const newCases = Math.round(
		district.population * CASE_MODEL.weeklyRate * preventionFactor * district.exposureMultiplier,
	);
	const careCapacity = district.baseCareCapacity + district.newTreatmentCapacity + district.temporaryORSCapacity;
	const treated = Math.min(newCases, careCapacity);
	return {
		id: district.id,
		permanentWater: district.permanentWater,
		effectiveWater,
		sanitation: district.sanitation,
		careCapacity,
		newCases,
		treated,
		untreated: newCases - treated,
	};
}

export function projectWeek(state: GameState): WeekProjection {
	const districtResults = mapDistricts(state.districts, projectDistrict);
	const districts = DISTRICT_IDS.map((id) => state.districts[id]);
	const results = DISTRICT_IDS.map((id) => districtResults[id]);
	const population = districts.reduce((sum, d) => sum + d.population, 0);
	const waterWeighted = districts.reduce((sum, d) => sum + d.population * d.permanentWater, 0);
	const waters = districts.map((d) => d.permanentWater);
	return {
		districtResults,
		townNewCases: results.reduce((sum, r) => sum + r.newCases, 0),
		townUntreated: results.reduce((sum, r) => sum + r.untreated, 0),
		permanentTownWaterPercent: Math.round(waterWeighted / population),
		waterGapPoints: Math.max(...waters) - Math.min(...waters),
	};
}

export function resolveWeek(state: GameState): GameState {
	if (state.phase !== "planning") return state;
	const report: WeekReport = { ...projectWeek(state), week: state.week, actionsTaken: state.weeklyActions };
	return {
		...state,
		phase: "report",
		history: [...state.history, report],
		cumulativeUntreated: state.cumulativeUntreated + report.townUntreated,
		undoStack: [],
	};
}

export function continueFromReport(state: GameState): GameState {
	if (state.phase !== "report") return state;
	if (state.week >= CAMPAIGN.weeks) return { ...state, phase: "results" };
	return {
		...state,
		phase: "planning",
		week: state.week + 1,
		credits: state.credits + CAMPAIGN.weeklyCreditGrant,
		supplyKits: Math.min(CAMPAIGN.maxKits, state.supplyKits + CAMPAIGN.weeklyKitGrant),
		actionPoints: CAMPAIGN.actionPointsPerWeek,
		districts: mapDistricts(state.districts, (d) => ({ ...d, temporaryWater: 0, temporaryORSCapacity: 0 })),
		weeklyActions: [],
	};
}

export function step(state: GameState, command: Command): GameState {
	switch (command.type) {
		case "act":
			return applyAction(state, command);
		case "undo":
			return undo(state);
		case "endWeek":
			return resolveWeek(state);
		case "continue":
			return continueFromReport(state);
		case "reset":
			return createInitialState();
	}
}
