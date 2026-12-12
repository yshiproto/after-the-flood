import { useRef } from "react";
import { canUndo } from "../game/actions";
import type { GameState } from "../game/types";

type Props = Readonly<{ state: GameState; onUndo: () => void; onReset: () => void }>;

const UNDO_REASON_ID = "undo-reason";

export function CampaignControls({ state, onUndo, onReset }: Props) {
	const confirm = useRef<HTMLDialogElement>(null);
	const undo = canUndo(state);

	return (
		<div className="campaign-controls">
			<button
				type="button"
				className="campaign-button"
				aria-disabled={!undo.allowed}
				aria-describedby={undo.allowed ? undefined : UNDO_REASON_ID}
				onClick={() => {
					if (undo.allowed) onUndo();
				}}
			>
				Undo Last Action
			</button>
			{!undo.allowed && (
				<p className="campaign-reason" id={UNDO_REASON_ID}>
					{undo.reason}
				</p>
			)}
			<button type="button" className="campaign-button" onClick={() => confirm.current?.showModal()}>
				Reset Campaign
			</button>
			<dialog ref={confirm} className="confirm-dialog" aria-labelledby="reset-confirm-heading">
				<h2 id="reset-confirm-heading">Reset the campaign?</h2>
				<p>This erases your saved progress and starts over at Week 1.</p>
				<form method="dialog" className="dialog-actions">
					<button type="submit" value="cancel" autoFocus>
						Keep playing
					</button>
					<button
						type="button"
						className="primary"
						onClick={() => {
							confirm.current?.close();
							onReset();
						}}
					>
						Reset Campaign
					</button>
				</form>
			</dialog>
		</div>
	);
}
