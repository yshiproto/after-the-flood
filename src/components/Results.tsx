import { useEffect, useRef } from "react";
import { DISTRICT_IDS, DISTRICT_START } from "../game/config";
import { evaluateEnding } from "../game/scoring";
import type { Comparison, GameState, TargetId, Tier } from "../game/types";

type Props = Readonly<{ state: GameState; onReplay: () => void }>;

const TIER_LABELS: Readonly<Record<Tier, string>> = {
	equitableRecovery: "Equitable Recovery",
	partialStabilization: "Partial Stabilization",
	unfinishedRecovery: "Unfinished Recovery",
};

const TARGET_LABELS: Readonly<Record<TargetId, { label: string; unit: string }>> = {
	townWater: { label: "Permanent town safe water", unit: "%" },
	waterGap: { label: "Water gap between districts", unit: " percentage points" },
	newCases: { label: "Final-week new cases", unit: "" },
	untreated: { label: "Final-week untreated cases", unit: "" },
	collaboration: { label: "Collaboration", unit: "" },
};

const COMPARISON_LABELS: Readonly<Record<Comparison, string>> = {
	atLeast: "at least",
	atMost: "at most",
};

export function Results({ state, onReplay }: Props) {
	const heading = useRef<HTMLHeadingElement>(null);
	const ending = evaluateEnding(state);
	const finalWeek = state.history.at(-1);

	useEffect(() => {
		heading.current?.focus();
	}, []);

	return (
		<main className="results">
			<header className="results-header">
				<p className="results-kicker">Campaign complete after {state.history.length} weeks</p>
				<h2 ref={heading} tabIndex={-1} data-tier={ending.tier}>
					{TIER_LABELS[ending.tier]}
				</h2>
				<p className="results-met" data-met={ending.met}>
					{ending.met} of {ending.targets.length} targets met
				</p>
			</header>
			<section aria-labelledby="results-targets-heading">
				<h3 id="results-targets-heading">Final targets</h3>
				<table className="results-table">
					<thead>
						<tr>
							<th scope="col">Measure</th>
							<th scope="col">Result</th>
							<th scope="col">Target</th>
							<th scope="col">Status</th>
						</tr>
					</thead>
					<tbody>
						{ending.targets.map((target) => {
							const { label, unit } = TARGET_LABELS[target.id];
							return (
								<tr key={target.id} data-target={target.id} data-passed={target.passed}>
									<th scope="row">{label}</th>
									<td data-field="value">
										{target.value}
										{unit}
									</td>
									<td>
										{COMPARISON_LABELS[target.comparison]} {target.threshold}
										{unit}
									</td>
									<td className={target.passed ? "status-met" : "status-missed"}>
										{target.passed ? "Met" : "Not met"}
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</section>
			{finalWeek && (
				<section aria-labelledby="results-districts-heading">
					<h3 id="results-districts-heading">Districts in the final week</h3>
					<table className="results-table">
						<thead>
							<tr>
								<th scope="col">District</th>
								<th scope="col">Permanent water</th>
								<th scope="col">Sanitation</th>
								<th scope="col">Weekly care capacity</th>
								<th scope="col">New cases</th>
								<th scope="col">Untreated</th>
							</tr>
						</thead>
						<tbody>
							{DISTRICT_IDS.map((id) => {
								const result = finalWeek.districtResults[id];
								return (
									<tr key={id} data-district={id}>
										<th scope="row">{DISTRICT_START[id].name}</th>
										<td data-field="permanentWater">{result.permanentWater}%</td>
										<td data-field="sanitation">{result.sanitation}%</td>
										<td data-field="careCapacity">{result.careCapacity}</td>
										<td data-field="newCases">{result.newCases}</td>
										<td data-field="untreated">{result.untreated}</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</section>
			)}
			<p className="estimate-note">
				<span className="estimate-label">fictional estimates</span> Case numbers come from a simplified model, not a
				prediction.
			</p>
			<div className="dialog-actions">
				<button type="button" className="primary" onClick={onReplay}>
					Replay
				</button>
			</div>
		</main>
	);
}
