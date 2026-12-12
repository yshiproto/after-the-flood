import { useRef } from "react";
import { TITLE_PREMISE } from "../content/copy";
import { useOpenOverlay } from "./Overlay";

type Props = Readonly<{
	resumable: boolean;
	onPlay: (opener: HTMLElement) => void;
	onContinue: () => void;
	onNewCampaign: (opener: HTMLElement) => void;
}>;

export function TitleScreen({ resumable, onPlay, onContinue, onNewCampaign }: Props) {
	const open = useOpenOverlay();
	const confirm = useRef<HTMLDialogElement>(null);

	return (
		<main className="title-screen">
			<h1>After the Flood</h1>
			<p className="title-premise">{TITLE_PREMISE}</p>
			<div className="title-actions">
				{resumable ? (
					<>
						<button type="button" className="primary" autoFocus onClick={onContinue}>
							Continue campaign
						</button>
						<button type="button" onClick={() => confirm.current?.showModal()}>
							New campaign
						</button>
					</>
				) : (
					<button type="button" className="primary" autoFocus onClick={(event) => onPlay(event.currentTarget)}>
						Play
					</button>
				)}
				<button type="button" onClick={(event) => open("tutorial", event.currentTarget)}>
					How to Play
				</button>
				<button type="button" onClick={(event) => open("sources", event.currentTarget)}>
					Sources
				</button>
			</div>
			{resumable && (
				<dialog ref={confirm} className="confirm-dialog" aria-labelledby="new-campaign-heading">
					<h2 id="new-campaign-heading">Start a new campaign?</h2>
					<p>This replaces your saved campaign and starts over at Week 1.</p>
					<form method="dialog" className="dialog-actions">
						<button type="submit" value="cancel">
							Keep my campaign
						</button>
						<button
							type="button"
							className="primary"
							onClick={(event) => {
								confirm.current?.close();
								onNewCampaign(event.currentTarget);
							}}
						>
							New campaign
						</button>
					</form>
				</dialog>
			)}
		</main>
	);
}
