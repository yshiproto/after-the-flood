import { Overlay, useOpenOverlay, type OverlayProps } from "./Overlay";

export function HelpModal(props: OverlayProps) {
	const open = useOpenOverlay();

	return (
		<Overlay {...props} labelledBy="help-heading" className="help-modal">
			<h2 id="help-heading">Help</h2>
			<ul className="help-links">
				<li>
					<button
						type="button"
						onClick={() => {
							open("tutorial", props.opener);
							props.onClose();
						}}
					>
						Show the tutorial
					</button>
				</li>
				<li>
					<button type="button" onClick={(event) => open("explainer", event.currentTarget)}>
						How the model works
					</button>
				</li>
				<li>
					<button type="button" onClick={(event) => open("sources", event.currentTarget)}>
						Sources and credits
					</button>
				</li>
			</ul>
			<div className="dialog-actions">
				<button type="button" className="primary" onClick={props.onClose}>
					Close
				</button>
			</div>
		</Overlay>
	);
}
