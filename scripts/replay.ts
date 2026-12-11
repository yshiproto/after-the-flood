import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { ACTIONS, canApplyAction, canUndo } from "../src/game/actions";
import { DISTRICT_IDS } from "../src/game/config";
import { createInitialState } from "../src/game/initialState";
import { evaluateEnding } from "../src/game/scoring";
import { projectWeek, step } from "../src/game/simulation";
import type { ActionKind, Command, DistrictId, DistrictResult, GameState } from "../src/game/types";

const USAGE = "usage: replay <route.json> [--bench <runs>]";

class UsageError extends Error {}

const isActionKind = (value: unknown): value is ActionKind => typeof value === "string" && Object.hasOwn(ACTIONS, value);

const isDistrictId = (value: unknown): value is DistrictId =>
	typeof value === "string" && (DISTRICT_IDS as readonly string[]).includes(value);

function parseCommand(value: unknown, index: number): Command {
	const { type, kind, district } = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
	if (type === "act") {
		if (!isActionKind(kind)) throw new UsageError(`command ${index}: unknown action kind ${JSON.stringify(kind)}`);
		if (!isDistrictId(district)) throw new UsageError(`command ${index}: unknown district ${JSON.stringify(district)}`);
		return { type, kind, district };
	}
	if (type === "undo" || type === "endWeek" || type === "continue" || type === "reset") return { type };
	throw new UsageError(`command ${index}: unknown command ${JSON.stringify(value)}`);
}

function parseRoute(path: string): Command[] {
	let raw: unknown;
	try {
		raw = JSON.parse(readFileSync(path, "utf8"));
	} catch (error) {
		throw new UsageError(`cannot read ${path}: ${(error as Error).message}`);
	}
	if (!Array.isArray(raw)) throw new UsageError(`${path} must hold a JSON array of commands`);
	return raw.map(parseCommand);
}

function parseArgs(argv: readonly string[]): { route: string; benchRuns?: number } {
	const [route, flag, runs, ...rest] = argv;
	if (!route || route.startsWith("--") || rest.length > 0) throw new UsageError(USAGE);
	if (flag === undefined) return { route };
	const benchRuns = Number(runs);
	if (flag !== "--bench" || !Number.isInteger(benchRuns) || benchRuns < 1) throw new UsageError(USAGE);
	return { route, benchRuns };
}

const formatDistrict = (r: DistrictResult) =>
	`${r.id} new=${r.newCases} untreated=${r.untreated} water=${r.permanentWater}% effective=${r.effectiveWater}% sanitation=${r.sanitation}% care=${r.careCapacity}`;

const formatDistricts = (results: Readonly<Record<DistrictId, DistrictResult>>) =>
	DISTRICT_IDS.map((id) => formatDistrict(results[id])).join(" | ");

const formatResources = (state: GameState) =>
	`credits=${state.credits} kits=${state.supplyKits} ap=${state.actionPoints}`;

const formatState = (label: string, state: GameState) =>
	`${label} week=${state.week} phase=${state.phase} ${formatResources(state)} collab=${state.collaboration} | ${formatDistricts(projectWeek(state).districtResults)}`;

function lineFor(before: GameState, command: Command, after: GameState): string | undefined {
	switch (command.type) {
		case "act": {
			const check = canApplyAction(before, command);
			if (!check.allowed) return `blocked ${command.kind} ${command.district} ${check.reason}`;
			const target = projectWeek(after).districtResults[command.district];
			return `act ${command.kind} ${command.district} ${formatResources(after)} collab=${after.collaboration} | ${formatDistrict(target)}`;
		}
		case "undo": {
			const check = canUndo(before);
			return check.allowed ? formatState("undo", after) : `blocked undo ${check.reason}`;
		}
		case "endWeek": {
			const report = after.history.at(-1);
			if (after === before || !report) return undefined;
			return `week ${report.week} ${formatResources(after)} new=${report.townNewCases} untreated=${report.townUntreated} water=${report.permanentTownWaterPercent}% gap=${report.waterGapPoints}pp collab=${after.collaboration} | ${formatDistricts(report.districtResults)}`;
		}
		case "continue":
			return after === before || after.phase !== "planning" ? undefined : formatState("start", after);
		case "reset":
			return formatState("reset", after);
	}
}

function replay(commands: readonly Command[]): { lines: string[]; final: GameState } {
	let state = createInitialState();
	const lines = [formatState("start", state)];
	for (const command of commands) {
		const next = step(state, command);
		const line = lineFor(state, command, next);
		if (line !== undefined) lines.push(line);
		state = next;
	}
	return { lines, final: state };
}

function bench(commands: readonly Command[], runs: number): string {
	const times: number[] = [];
	let final = createInitialState();
	for (let run = 0; run < runs; run++) {
		const start = performance.now();
		final = commands.reduce(step, createInitialState());
		times.push(performance.now() - start);
	}
	times.sort((a, b) => a - b);
	const middle = Math.floor(runs / 2);
	const median = runs % 2 === 1 ? times[middle]! : (times[middle - 1]! + times[middle]!) / 2;
	return `bench runs=${runs} median_ms=${median.toFixed(4)} min_ms=${times[0]!.toFixed(4)} max_ms=${times.at(-1)!.toFixed(4)} end=week${final.week}/${final.phase}`;
}

function main(argv: readonly string[]): number {
	const { route, benchRuns } = parseArgs(argv);
	const commands = parseRoute(route);
	if (benchRuns !== undefined) {
		console.log(bench(commands, benchRuns));
		return 0;
	}
	const { lines, final } = replay(commands);
	console.log(lines.join("\n"));
	if (final.phase !== "results") {
		console.error(`replay: ${route} stops in week ${final.week} during ${final.phase}, before the results`);
		return 1;
	}
	console.log(`history ${final.history.map((r) => `week${r.week}=${r.townNewCases}/${r.townUntreated}`).join(" ")}`);
	console.log(JSON.stringify(evaluateEnding(final)));
	return 0;
}

try {
	process.exitCode = main(process.argv.slice(2));
} catch (error) {
	if (!(error instanceof UsageError)) throw error;
	console.error(`replay: ${error.message}`);
	process.exitCode = 2;
}
