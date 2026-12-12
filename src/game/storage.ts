import { ACTIONS } from "./actions";
import { ACTION_EFFECTS, CAMPAIGN, DISTRICT_IDS, DISTRICT_START, MAX_PERCENT } from "./config";
import type {
	Action,
	ActionKind,
	District,
	DistrictId,
	DistrictResult,
	GameState,
	Phase,
	Snapshot,
	WeekReport,
} from "./types";

export const SAVE_KEY = "after-the-flood-save-v1";

export type ParsedSave = Readonly<{ ok: true; state: GameState }> | Readonly<{ ok: false; error: string }>;

export function isResumable(state: GameState): boolean {
	return state.phase !== "planning" || state.week > 1 || state.weeklyActions.length > 0;
}

class InvalidSave extends Error {}

type Fields = Readonly<Record<string, unknown>>;

const PHASES: readonly Phase[] = ["planning", "report", "results"];
const ACTION_KINDS = Object.keys(ACTIONS) as readonly ActionKind[];

function ensure(condition: boolean, path: string, message: string): asserts condition {
	if (!condition) throw new InvalidSave(`${path} ${message}`);
}

function fields(value: unknown, path: string): Fields {
	ensure(typeof value === "object" && value !== null && !Array.isArray(value), path, "must be an object");
	return value as Fields;
}

function int(value: unknown, path: string, min: number, max = Number.MAX_SAFE_INTEGER): number {
	ensure(Number.isInteger(value), path, "must be an integer");
	const n = value as number;
	ensure(n >= min && n <= max, path, `must be within ${min} to ${max}`);
	return n;
}

const count = (value: unknown, path: string) => int(value, path, 0);
const percent = (value: unknown, path: string) => int(value, path, 0, MAX_PERCENT);

function bool(value: unknown, path: string): boolean {
	ensure(typeof value === "boolean", path, "must be a boolean");
	return value;
}

function oneOf<T extends string>(value: unknown, path: string, options: readonly T[]): T {
	ensure(options.includes(value as T), path, `must be one of ${options.join(", ")}`);
	return value as T;
}

function list<T>(value: unknown, path: string, read: (item: unknown, path: string, index: number) => T): T[] {
	ensure(Array.isArray(value), path, "must be an array");
	return value.map((item, index) => read(item, `${path}[${index}]`, index));
}

function byDistrict<T>(value: unknown, path: string, read: (item: unknown, path: string, id: DistrictId) => T) {
	const record = fields(value, path);
	const entries = DISTRICT_IDS.map((id) => [id, read(record[id], `${path}.${id}`, id)] as const);
	return Object.fromEntries(entries) as Record<DistrictId, T>;
}

function readAction(value: unknown, path: string): Action {
	const f = fields(value, path);
	return {
		kind: oneOf(f.kind, `${path}.kind`, ACTION_KINDS),
		district: oneOf(f.district, `${path}.district`, DISTRICT_IDS),
	};
}

function readDistrict(value: unknown, path: string, id: DistrictId): District {
	const f = fields(value, path);
	const start = DISTRICT_START[id];
	ensure(f.id === id, `${path}.id`, `must equal its key ${id}`);
	for (const key of ["name", "population", "baseCareCapacity", "exposureMultiplier"] as const) {
		ensure(f[key] === start[key], `${path}.${key}`, `must equal the campaign constant ${start[key]}`);
	}
	const treatmentPointBuilt = bool(f.treatmentPointBuilt, `${path}.treatmentPointBuilt`);
	const newTreatmentCapacity = treatmentPointBuilt ? ACTION_EFFECTS.treatmentPointCapacity : 0;
	ensure(
		f.newTreatmentCapacity === newTreatmentCapacity,
		`${path}.newTreatmentCapacity`,
		`must be ${newTreatmentCapacity} when treatmentPointBuilt is ${treatmentPointBuilt}`,
	);
	const coDesignDone = bool(f.coDesignDone, `${path}.coDesignDone`);
	const coDesignBonusPending = bool(f.coDesignBonusPending, `${path}.coDesignBonusPending`);
	ensure(!coDesignBonusPending || coDesignDone, `${path}.coDesignBonusPending`, "requires coDesignDone");
	return {
		...start,
		id,
		permanentWater: percent(f.permanentWater, `${path}.permanentWater`),
		sanitation: percent(f.sanitation, `${path}.sanitation`),
		newTreatmentCapacity,
		temporaryWater: percent(f.temporaryWater, `${path}.temporaryWater`),
		temporaryORSCapacity: count(f.temporaryORSCapacity, `${path}.temporaryORSCapacity`),
		treatmentPointBuilt,
		coDesignDone,
		coDesignBonusPending,
	};
}

function readDistrictResult(value: unknown, path: string, id: DistrictId): DistrictResult {
	const f = fields(value, path);
	ensure(f.id === id, `${path}.id`, `must equal its key ${id}`);
	const newCases = count(f.newCases, `${path}.newCases`);
	const treated = count(f.treated, `${path}.treated`);
	const untreated = count(f.untreated, `${path}.untreated`);
	ensure(treated + untreated === newCases, `${path}.untreated`, "must equal newCases minus treated");
	return {
		id,
		permanentWater: percent(f.permanentWater, `${path}.permanentWater`),
		effectiveWater: percent(f.effectiveWater, `${path}.effectiveWater`),
		sanitation: percent(f.sanitation, `${path}.sanitation`),
		careCapacity: count(f.careCapacity, `${path}.careCapacity`),
		newCases,
		treated,
		untreated,
	};
}

function readReport(value: unknown, path: string, index: number): WeekReport {
	const f = fields(value, path);
	ensure(f.week === index + 1, `${path}.week`, `must be ${index + 1}`);
	return {
		week: index + 1,
		actionsTaken: list(f.actionsTaken, `${path}.actionsTaken`, readAction),
		districtResults: byDistrict(f.districtResults, `${path}.districtResults`, readDistrictResult),
		townNewCases: count(f.townNewCases, `${path}.townNewCases`),
		townUntreated: count(f.townUntreated, `${path}.townUntreated`),
		permanentTownWaterPercent: percent(f.permanentTownWaterPercent, `${path}.permanentTownWaterPercent`),
		waterGapPoints: percent(f.waterGapPoints, `${path}.waterGapPoints`),
	};
}

const sameActions = (a: readonly Action[], b: readonly Action[]) =>
	a.length === b.length && a.every((action, i) => action.kind === b[i]?.kind && action.district === b[i]?.district);

function readSnapshot(value: unknown, path: string): Snapshot {
	const f = fields(value, path);
	ensure(f.saveVersion === 1, `${path}.saveVersion`, "must be 1");
	const phase = oneOf(f.phase, `${path}.phase`, PHASES);
	const week = int(f.week, `${path}.week`, 1, CAMPAIGN.weeks);
	const actionPoints = int(f.actionPoints, `${path}.actionPoints`, 0, CAMPAIGN.actionPointsPerWeek);
	const weeklyActions = list(f.weeklyActions, `${path}.weeklyActions`, readAction);
	const history = list(f.history, `${path}.history`, readReport);
	const cumulativeUntreated = count(f.cumulativeUntreated, `${path}.cumulativeUntreated`);

	ensure(
		actionPoints + weeklyActions.length * CAMPAIGN.actionPointCost === CAMPAIGN.actionPointsPerWeek,
		`${path}.weeklyActions`,
		`must account for the ${CAMPAIGN.actionPointsPerWeek - actionPoints} AP spent`,
	);
	if (phase === "planning") {
		ensure(history.length === week - 1, `${path}.history`, `must hold ${week - 1} reports in planning`);
	} else {
		ensure(history.length === week, `${path}.history`, `must hold ${week} reports in ${phase}`);
		const last = history.at(-1);
		ensure(last?.week === week, `${path}.history`, `must end with the week ${week} report`);
		ensure(sameActions(last.actionsTaken, weeklyActions), `${path}.weeklyActions`, "must match the last report");
	}
	ensure(phase !== "results" || week === CAMPAIGN.weeks, `${path}.phase`, `results requires week ${CAMPAIGN.weeks}`);
	ensure(
		cumulativeUntreated === history.reduce((sum, report) => sum + report.townUntreated, 0),
		`${path}.cumulativeUntreated`,
		"must equal the sum of untreated cases in history",
	);

	return {
		phase,
		week,
		credits: count(f.credits, `${path}.credits`),
		supplyKits: int(f.supplyKits, `${path}.supplyKits`, 0, CAMPAIGN.maxKits),
		actionPoints,
		collaboration: int(f.collaboration, `${path}.collaboration`, 0, CAMPAIGN.maxCollaboration),
		districts: byDistrict(f.districts, `${path}.districts`, readDistrict),
		weeklyActions,
		history,
		cumulativeUntreated,
		saveVersion: 1,
	};
}

function readState(value: unknown): GameState {
	const snapshot = readSnapshot(value, "save");
	const undoStack = list(fields(value, "save").undoStack, "save.undoStack", (item, path, index) => {
		const previous = readSnapshot(item, path);
		ensure(previous.phase === "planning", `${path}.phase`, "must be planning");
		ensure(previous.week === snapshot.week, `${path}.week`, `must be ${snapshot.week}`);
		ensure(previous.weeklyActions.length === index, `${path}.weeklyActions`, `must hold ${index} actions`);
		return previous;
	});
	if (snapshot.phase === "planning") {
		ensure(
			undoStack.length === snapshot.weeklyActions.length,
			"save.undoStack",
			"must hold one snapshot per action this week",
		);
	} else {
		ensure(undoStack.length === 0, "save.undoStack", `must be empty in ${snapshot.phase}`);
	}
	return { ...snapshot, undoStack };
}

export function parseSave(raw: string): ParsedSave {
	try {
		return { ok: true, state: readState(JSON.parse(raw)) };
	} catch (error) {
		if (error instanceof InvalidSave) return { ok: false, error: error.message };
		if (error instanceof SyntaxError) return { ok: false, error: `save is not valid JSON: ${error.message}` };
		return { ok: false, error: String(error) };
	}
}

export function loadSave(): string | null {
	try {
		return localStorage.getItem(SAVE_KEY);
	} catch {
		return null;
	}
}

export function saveGame(state: GameState): void {
	try {
		localStorage.setItem(SAVE_KEY, JSON.stringify(state));
	} catch {
		// Storage can be full or disabled; the campaign stays playable without a save.
	}
}
