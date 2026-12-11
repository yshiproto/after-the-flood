import { ACTIONS } from "../game/actions";
import type { ActionKind, DistrictId, GameState } from "../game/types";
import { ActionCard } from "./ActionCard";

type Props = Readonly<{
	state: GameState;
	selected: DistrictId;
	onApply: (kind: ActionKind, district: DistrictId) => void;
}>;

const KINDS = Object.keys(ACTIONS) as readonly ActionKind[];

export function ActionPanel({ state, selected, onApply }: Props) {
	return (
		<section className="action-panel" aria-labelledby="action-panel-heading">
			<h2 id="action-panel-heading">Actions for {state.districts[selected].name}</h2>
			<ul className="action-list">
				{KINDS.map((kind) => (
					<ActionCard key={kind} kind={kind} state={state} district={selected} onApply={(k) => onApply(k, selected)} />
				))}
			</ul>
		</section>
	);
}
