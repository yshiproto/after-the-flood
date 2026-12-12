import { TITLE_PREMISE } from "../content/copy";
import { useOpenOverlay } from "./Overlay";

type Props = Readonly<{ onPlay: (opener: HTMLElement) => void }>;

export function TitleScreen({ onPlay }: Props) {
	const open = useOpenOverlay();

	return (
		<main className="title-screen">
			<h1>After the Flood</h1>
			<p className="title-premise">{TITLE_PREMISE}</p>
			<div className="title-actions">
				<button type="button" className="primary" autoFocus onClick={(event) => onPlay(event.currentTarget)}>
					Play
				</button>
				<button type="button" onClick={(event) => open("tutorial", event.currentTarget)}>
					How to Play
				</button>
				<button type="button" onClick={(event) => open("sources", event.currentTarget)}>
					Sources
				</button>
			</div>
		</main>
	);
}
