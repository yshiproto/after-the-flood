import { useRef } from "react";
import type { GameState } from "../game/types";

type Props = Readonly<{ state: GameState; onEndWeek: () => void }>;

export function EndWeekBar({ state, onEndWeek }: Props) {
	const confirm = useRef<HTMLDialogElement>(null);
	const remaining = `Actions remaining: ${state.actionPoints}`;

	return (
		<footer className="end-week-bar">
			<p className="actions-remaining">{remaining}</p>
			<button
				type="button"
				className="end-week-button"
				onClick={() => (state.actionPoints > 0 ? confirm.current?.showModal() : onEndWeek())}
			>
				End Week
			</button>
			<dialog ref={confirm} className="confirm-dialog" aria-labelledby="end-week-confirm-heading">
				<h2 id="end-week-confirm-heading">End Week {state.week}?</h2>
				<p>{remaining}</p>
				<p>Unused actions do not carry over to next week.</p>
				<form method="dialog" className="dialog-actions">
					<button type="submit" value="cancel" autoFocus>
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
		</footer>
	);
}
