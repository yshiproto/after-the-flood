import { useSyncExternalStore } from "react";
import { createInitialState } from "../game/initialState";
import { step } from "../game/simulation";
import { loadSave, parseSave, saveGame } from "../game/storage";
import type { Command, GameState } from "../game/types";

export type Game = Readonly<{
	state: GameState;
	loadFailed: boolean;
	dispatch: (command: Command) => void;
	startNewGame: () => void;
}>;

type Session = Readonly<{ state: GameState; loadFailed: boolean }>;

const listeners = new Set<() => void>();
let session: Session | undefined;
let lastSaveMs: number | null = null;

function loadSession(): Session {
	const raw = loadSave();
	if (raw === null) return { state: createInitialState(), loadFailed: false };
	const parsed = parseSave(raw);
	return parsed.ok ? { state: parsed.state, loadFailed: false } : { state: createInitialState(), loadFailed: true };
}

function getSession(): Session {
	session ??= loadSession();
	return session;
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

function commit(state: GameState) {
	const start = performance.now();
	saveGame(state);
	lastSaveMs = performance.now() - start;
	session = { state, loadFailed: false };
	for (const listener of listeners) listener();
}

function dispatch(command: Command) {
	const { state } = getSession();
	const next = step(state, command);
	if (next !== state) commit(next);
}

function startNewGame() {
	commit(createInitialState());
}

export function getLastSaveMs(): number | null {
	return lastSaveMs;
}

export function useGame(): Game {
	const { state, loadFailed } = useSyncExternalStore(subscribe, getSession);
	return { state, loadFailed, dispatch, startNewGame };
}
