import { useRef, useState } from "react";
import { TUTORIAL_STEPS } from "../content/copy";
import { DISCLAIMER } from "../content/sources";
import { Overlay, type OverlayProps } from "./Overlay";

export function Tutorial(props: OverlayProps) {
	const [index, setIndex] = useState(0);
	const primary = useRef<HTMLButtonElement>(null);
	const step = TUTORIAL_STEPS[index];
	if (!step) throw new Error(`The tutorial has no step ${index + 1}`);
	const last = index === TUTORIAL_STEPS.length - 1;

	return (
		<Overlay {...props} labelledBy="tutorial-heading" className="tutorial">
			<p className="overlay-kicker">
				How to play, step {index + 1} of {TUTORIAL_STEPS.length}
			</p>
			<h2 id="tutorial-heading">{step.title}</h2>
			<p>{step.body}</p>
			<p className="disclaimer">{DISCLAIMER}</p>
			<div className="dialog-actions">
				{!last && (
					<button type="button" className="dialog-skip" onClick={props.onClose}>
						Skip
					</button>
				)}
				{index > 0 && (
					<button
						type="button"
						onClick={() => {
							if (index === 1) primary.current?.focus();
							setIndex(index - 1);
						}}
					>
						Back
					</button>
				)}
				<button
					ref={primary}
					type="button"
					className="primary"
					onClick={() => (last ? props.onClose() : setIndex(index + 1))}
				>
					{last ? "Done" : "Next"}
				</button>
			</div>
		</Overlay>
	);
}
