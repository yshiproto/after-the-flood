import { useRef, type Ref } from "react";
import { useGame } from "../app/useGame";
import type { GameState } from "../game/types";
import { CampaignControls } from "./CampaignControls";
import { LoadErrorNotice } from "./LoadErrorNotice";

type Props = Readonly<{ state: GameState; onEndWeek: () => void; ref: Ref<HTMLButtonElement> }>;

export function EndWeekBar({ state, onEndWeek, ref }: Props) {
	const confirm = useRef<HTMLDialogElement>(null);
	const keepPlanning = useRef<HTMLButtonElement>(null);
	const { dispatch, loadFailed, startNewGame } = useGame();
	const remaining = `Actions remaining: ${state.actionPoints}`;

	const endWeek = () => {
		if (state.actionPoints === 0) return onEndWeek();
		confirm.current?.showModal();
		keepPlanning.current?.focus();
	};

	return (
		<footer className="end-week-bar">
			<CampaignControls
				state={state}
				onUndo={() => dispatch({ type: "undo" })}
				onReset={() => dispatch({ type: "reset" })}
			/>
			<p className="actions-remaining">{remaining}</p>
			<button ref={ref} type="button" className="end-week-button" onClick={endWeek}>
				End Week
			</button>
			<dialog ref={confirm} className="confirm-dialog" aria-labelledby="end-week-confirm-heading">
				<h2 id="end-week-confirm-heading">End Week {state.week}?</h2>
				<p>{remaining}</p>
				<p>Unused actions do not carry over to next week.</p>
				<form method="dialog" className="dialog-actions">
					<button ref={keepPlanning} type="submit" value="cancel">
						Keep planning
					</button>
					<button
						type="button"
						className="primary"
						onClick={() => {
							confirm.current?.close();
							onEndWeek();
						}}
					>
						End Week
					</button>
				</form>
			</dialog>
			{loadFailed && <LoadErrorNotice onNewGame={startNewGame} />}
		</footer>
	);
}
