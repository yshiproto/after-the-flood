import { CAMPAIGN, DISTRICT_START, mapDistricts } from "./config";
import type { GameState } from "./types";

export function createInitialState(): GameState {
	return {
		phase: "planning",
		week: 1,
		credits: CAMPAIGN.startingCredits,
		supplyKits: CAMPAIGN.startingKits,
		actionPoints: CAMPAIGN.actionPointsPerWeek,
		collaboration: CAMPAIGN.startingCollaboration,
		districts: mapDistricts(DISTRICT_START, (start, id) => ({
			id,
			...start,
			newTreatmentCapacity: 0,
			temporaryWater: 0,
			temporaryORSCapacity: 0,
			treatmentPointBuilt: false,
			coDesignDone: false,
			coDesignBonusPending: false,
		})),
		weeklyActions: [],
		history: [],
		cumulativeUntreated: 0,
		undoStack: [],
		saveVersion: 1,
	};
}
