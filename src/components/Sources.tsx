import LICENSE from "../../LICENSE?raw";
import { ACKNOWLEDGMENTS, DISCLAIMER, REFERENCES } from "../content/sources";
import { Overlay, type OverlayProps } from "./Overlay";

export function Sources(props: OverlayProps) {
	return (
		<Overlay {...props} labelledBy="sources-heading" className="sources-screen">
			<div className="sources-content">
				<header className="sources-header">
					<h2 id="sources-heading">Sources and credits</h2>
					<button type="button" className="primary" onClick={props.onClose}>
						Back
					</button>
				</header>
				<section aria-labelledby="sources-disclaimer-heading">
					<h3 id="sources-disclaimer-heading">About this game</h3>
					<p className="disclaimer">{DISCLAIMER}</p>
				</section>
				<section aria-labelledby="sources-references-heading">
					<h3 id="sources-references-heading">References</h3>
					<ul className="reference-list">
						{REFERENCES.map((reference) => (
							<li key={reference.id} data-reference={reference.id}>
								{reference.before}
								{reference.italic && <i>{reference.italic}</i>}
								{reference.after}
								<a href={reference.url} target="_blank" rel="noreferrer">
									{reference.url}
								</a>
								.
							</li>
						))}
					</ul>
				</section>
				<section aria-labelledby="sources-acknowledgments-heading">
					<h3 id="sources-acknowledgments-heading">Acknowledgments</h3>
					{ACKNOWLEDGMENTS.map((line) => (
						<p key={line}>{line}</p>
					))}
				</section>
				<section aria-labelledby="sources-license-heading">
					<h3 id="sources-license-heading">License</h3>
					<pre className="license-text">{LICENSE.trim()}</pre>
				</section>
			</div>
		</Overlay>
	);
}
