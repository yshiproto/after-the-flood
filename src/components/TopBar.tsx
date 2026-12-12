import type { RefObject } from "react";
import { CAMPAIGN } from "../game/config";
import type { GameState } from "../game/types";
import { useOpenOverlay } from "./Overlay";

type Props = Readonly<{ state: GameState; helpRef: RefObject<HTMLButtonElement | null> }>;

export function TopBar({ state, helpRef }: Props) {
	const open = useOpenOverlay();
	const stats = [
		{ id: "week", label: "Week", value: `${state.week} of ${CAMPAIGN.weeks}` },
		{ id: "credits", label: "Credits", value: String(state.credits) },
		{ id: "kits", label: "Supply kits", value: `${state.supplyKits} / ${CAMPAIGN.maxKits}` },
		{ id: "ap", label: "Action points", value: `${state.actionPoints} / ${CAMPAIGN.actionPointsPerWeek}` },
		{ id: "collaboration", label: "Collaboration", value: `${state.collaboration} / ${CAMPAIGN.maxCollaboration}` },
	];

	return (
		<header className="top-bar">
			<h1>After the Flood</h1>
			<dl className="top-bar-stats" aria-label="Campaign status">
				{stats.map(({ id, label, value }) => (
					<div key={id} data-stat={id}>
						<dt>{label}</dt>
						<dd>{value}</dd>
					</div>
				))}
			</dl>
			<button type="button" ref={helpRef} className="help-button" onClick={(event) => open("help", event.currentTarget)}>
				Help
			</button>
		</header>
	);
}
