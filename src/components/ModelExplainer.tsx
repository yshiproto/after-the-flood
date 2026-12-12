import { MODEL_EXPLAINER } from "../content/copy";
import { Overlay, useOpenOverlay, type OverlayProps } from "./Overlay";

export function ModelExplainerLink() {
	const open = useOpenOverlay();

	return (
		<button type="button" className="link-button" onClick={(event) => open("explainer", event.currentTarget)}>
			How the model works
		</button>
	);
}

export function ModelExplainer(props: OverlayProps) {
	return (
		<Overlay {...props} labelledBy="explainer-heading" className="model-explainer">
			<h2 id="explainer-heading">How the model works</h2>
			<p>
				<span className="estimate-label">fictional estimates</span>
			</p>
			{MODEL_EXPLAINER.map((paragraph) => (
				<p key={paragraph}>{paragraph}</p>
			))}
			<div className="dialog-actions">
				<button type="button" className="primary" onClick={props.onClose}>
					Close
				</button>
			</div>
		</Overlay>
	);
}
