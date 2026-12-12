import { ACTIONS, canApplyAction } from "./actions";
import { CAMPAIGN, DISTRICT_IDS } from "./config";
import { createInitialState } from "./initialState";
import { step } from "./simulation";
import type { Action, ActionKind, Command, GameState, Phase } from "./types";

export const SAVE_KEY = "after-the-flood-save-v1";

export type ParsedSave = Readonly<{ ok: true; state: GameState }> | Readonly<{ ok: false; error: string }>;

export function isResumable(state: GameState): boolean {
	return state.phase !== "planning" || state.week > 1 || state.weeklyActions.length > 0;
}

class InvalidSave extends Error {}

type Fields = Readonly<Record<string, unknown>>;

type LoggedCommand = Readonly<{ command: Command; path: string }>;

const PHASES: readonly Phase[] = ["planning", "report", "results"];
const ACTION_KINDS = Object.keys(ACTIONS) as readonly ActionKind[];

function ensure(condition: boolean, path: string, message: string): asserts condition {
	if (!condition) throw new InvalidSave(`${path} ${message}`);
}

function fields(value: unknown, path: string): Fields {
	ensure(typeof value === "object" && value !== null && !Array.isArray(value), path, "must be an object");
	return value as Fields;
}

function oneOf<T extends string>(value: unknown, path: string, options: readonly T[]): T {
	ensure(options.includes(value as T), path, `must be one of ${options.join(", ")}`);
	return value as T;
}

function boundedArray(value: unknown, path: string, limit: number): unknown[] {
	ensure(Array.isArray(value), path, "must be an array");
	ensure(value.length <= limit, path, `length must not exceed ${limit}`);
	return value;
}

function list<T>(value: unknown, path: string, limit: number, read: (item: unknown, path: string) => T): T[] {
	return boundedArray(value, path, limit).map((item, index) => read(item, `${path}[${index}]`));
}

function readAction(value: unknown, path: string): Action {
	const f = fields(value, path);
	return {
		kind: oneOf(f.kind, `${path}.kind`, ACTION_KINDS),
		district: oneOf(f.district, `${path}.district`, DISTRICT_IDS),
	};
}

const acts = (actions: readonly Action[], path: string): LoggedCommand[] =>
	actions.map((action, index) => ({ command: { type: "act", ...action }, path: `${path}[${index}]` }));

function readLog(save: Fields): LoggedCommand[] {
	const phase = oneOf(save.phase, "save.phase", PHASES);
	const history = boundedArray(save.history, "save.history", CAMPAIGN.weeks);
	boundedArray(save.weeklyActions, "save.weeklyActions", CAMPAIGN.actionPointsPerWeek);
	history.forEach((report, index) => {
		const path = `save.history[${index}]`;
		boundedArray(fields(report, path).actionsTaken, `${path}.actionsTaken`, CAMPAIGN.actionPointsPerWeek);
	});
	const weeks = list(save.history, "save.history", CAMPAIGN.weeks, (report, path): LoggedCommand[] => [
		...acts(
			list(fields(report, path).actionsTaken, `${path}.actionsTaken`, CAMPAIGN.actionPointsPerWeek, readAction),
			`${path}.actionsTaken`,
		),
		{ command: { type: "endWeek" }, path },
	]);
	const log = weeks.flatMap((week, index): LoggedCommand[] =>
		index < weeks.length - 1 || phase !== "report"
			? [...week, { command: { type: "continue" }, path: `save.history[${index}]` }]
			: week,
	);
	if (phase !== "planning") return log;
	return [
		...log,
		...acts(
			list(save.weeklyActions, "save.weeklyActions", CAMPAIGN.actionPointsPerWeek, readAction),
			"save.weeklyActions",
		),
	];
}

function refusal(state: GameState, command: Command): string {
	if (command.type === "act") return canApplyAction(state, command).reason ?? "";
	return `${command.type} is not possible in ${state.phase}`;
}

function replay(log: readonly LoggedCommand[]): GameState {
	return log.reduce((state, { command, path }) => {
		const next = step(state, command);
		if (next === state) throw new InvalidSave(`${path} cannot be replayed: ${refusal(state, command)}`);
		return next;
	}, createInitialState());
}

function match(expected: unknown, actual: unknown, path: string): void {
	if (Array.isArray(expected)) {
		ensure(
			Array.isArray(actual) && actual.length === expected.length,
			path,
			`length must be ${expected.length} to match the replayed actions`,
		);
		expected.forEach((item, index) => match(item, actual[index], `${path}[${index}]`));
	} else if (typeof expected === "object" && expected !== null) {
		const record = fields(actual, path);
		for (const key of Object.keys(record)) ensure(Object.hasOwn(expected, key), `${path}.${key}`, "is not part of a save");
		for (const [key, value] of Object.entries(expected)) {
			ensure(Object.hasOwn(record, key), `${path}.${key}`, "is missing from the save");
			match(value, record[key], `${path}.${key}`);
		}
	} else {
		ensure(Object.is(actual, expected), path, `must be ${JSON.stringify(expected)} to match the replayed actions`);
	}
}

function readState(value: unknown): GameState {
	const save = fields(value, "save");
	ensure(save.saveVersion === 1, "save.saveVersion", "must be 1");
	const state = replay(readLog(save));
	match(state, save, "save");
	return state;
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
