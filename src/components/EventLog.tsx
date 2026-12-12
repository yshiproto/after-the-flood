import { useState } from "react";
import { ACTIONS } from "../game/actions";
import { DISTRICT_START } from "../game/config";
import type { Action, GameState } from "../game/types";
import { ACTION_LABELS } from "./ActionCard";

type Props = Readonly<{ state: GameState }>;

type WeekGroup = Readonly<{ week: number; title: string; actions: readonly Action[] }>;

const spent = ({ kind }: Action) => `${ACTIONS[kind].credits} credits, ${ACTIONS[kind].kits} kits spent`;

export function EventLog({ state }: Props) {
	const [expanded, setExpanded] = useState(false);
	const finalized: WeekGroup[] = state.history
		.map((report) => ({ week: report.week, title: `Week ${report.week}`, actions: report.actionsTaken }))
		.reverse();
	const groups =
		state.phase === "planning"
			? [{ week: state.week, title: `Week ${state.week}, in progress`, actions: state.weeklyActions }, ...finalized]
			: finalized;
	const latest = groups[0];
	const lastAction = latest?.actions.at(-1);
	const summary = lastAction
		? `${ACTION_LABELS[lastAction.kind]} in ${DISTRICT_START[lastAction.district].name}`
		: `Week ${latest?.week ?? state.week}: No actions`;
	return (
		<section className={expanded ? "event-log is-expanded" : "event-log"} aria-labelledby="event-log-heading" tabIndex={0}>
			<div className="event-log-bar">
				<h2 id="event-log-heading">Event log</h2>
				<p className="event-log-summary" title={summary}>{summary}</p>
				<button type="button" aria-expanded={expanded} aria-controls="event-log-history" onClick={() => setExpanded(!expanded)}>
					{expanded ? "Close" : "History"}
				</button>
			</div>
			<ol id="event-log-history" className="event-log-weeks" hidden={!expanded}>
				{groups.map((group) => (
					<li key={group.week} data-week={group.week}>
						<h3>{group.title}</h3>
						{group.actions.length > 0 ? (
							<ul>
								{group.actions.map((action, index) => (
									<li key={index}>
										<span>
											{ACTION_LABELS[action.kind]} in {DISTRICT_START[action.district].name}
										</span>
										<span className="event-cost">{spent(action)}</span>
									</li>
								))}
							</ul>
						) : (
							<p className="event-empty">No actions.</p>
						)}
					</li>
				))}
			</ol>
		</section>
	);
}
