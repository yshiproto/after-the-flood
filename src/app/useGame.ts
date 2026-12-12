import { useReducer } from "react";
import { createInitialState } from "../game/initialState";
import { step } from "../game/simulation";
import type { Command, GameState } from "../game/types";

export type Game = Readonly<{ state: GameState; dispatch: (command: Command) => void }>;

export function useGame(): Game {
	const [state, dispatch] = useReducer(step, undefined, createInitialState);
	return { state, dispatch };
}
