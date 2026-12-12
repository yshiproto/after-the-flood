import { useEffect, useRef } from "react";
import { DISTRICT_IDS, DISTRICT_START } from "../game/config";
import { weekNotes } from "../game/narrative";
import type { WeekReport as Report } from "../game/types";
import { ACTION_LABELS } from "./ActionCard";

type Props = Readonly<{ report: Report; previous: Report | undefined; onContinue: () => void }>;

const FIRST_WEEK = "first week";

const FOCUSABLE = "button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex='-1'])";

const signed = (change: number) => (change > 0 ? `+${change}` : change < 0 ? `−${-change}` : "0");

const change = (now: number, before: number | undefined, unit = "") =>
	before === undefined ? FIRST_WEEK : `${signed(now - before)}${unit}`;

export function WeekReport({ report, previous, onContinue }: Props) {
	const dialog = useRef<HTMLElement>(null);
	const continueButton = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		continueButton.current?.focus();
		const keepTabInside = (event: KeyboardEvent) => {
			if (event.key !== "Tab" || !dialog.current) return;
			event.preventDefault();
			const controls = [...dialog.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
			const index = controls.findIndex((control) => control === document.activeElement);
			const next = event.shiftKey ? (index <= 0 ? controls.length - 1 : index - 1) : (index + 1) % controls.length;
			controls[next]?.focus();
		};
		document.addEventListener("keydown", keepTabInside);
		return () => document.removeEventListener("keydown", keepTabInside);
	}, []);

	return (
		<div className="modal-backdrop">
			<section
				ref={dialog}
				className="week-report"
				role="dialog"
				aria-modal="true"
				aria-labelledby="week-report-heading"
				aria-describedby="week-report-summary"
			>
				<h2 id="week-report-heading">Week {report.week} report</h2>
				<p id="week-report-summary">
					{report.townNewCases} new cases across town, {report.townUntreated} untreated{" "}
					<span className="estimate-label">fictional estimates</span>
				</p>
				<table className="report-table">
					<thead>
						<tr>
							<th scope="col">District</th>
							<th scope="col">New cases</th>
							<th scope="col">Treated</th>
							<th scope="col">Untreated</th>
							<th scope="col">Change in new cases</th>
							<th scope="col">Effective water</th>
							<th scope="col">Permanent water</th>
						</tr>
					</thead>
					<tbody>
						{DISTRICT_IDS.map((id) => {
							const result = report.districtResults[id];
							return (
								<tr key={id} data-district={id}>
									<th scope="row">{DISTRICT_START[id].name}</th>
									<td data-field="newCases">{result.newCases}</td>
									<td data-field="treated">{result.treated}</td>
									<td data-field="untreated">{result.untreated}</td>
									<td data-field="change">{change(result.newCases, previous?.districtResults[id].newCases)}</td>
									<td data-field="effectiveWater">{result.effectiveWater}%</td>
									<td data-field="permanentWater">{result.permanentWater}%</td>
								</tr>
							);
						})}
					</tbody>
					<tfoot>
						<tr data-district="town">
							<th scope="row">Town</th>
							<td data-field="newCases">{report.townNewCases}</td>
							<td data-field="treated">{report.townNewCases - report.townUntreated}</td>
							<td data-field="untreated">{report.townUntreated}</td>
							<td data-field="change">{change(report.townNewCases, previous?.townNewCases)}</td>
							<td />
							<td data-field="permanentWater">{report.permanentTownWaterPercent}%</td>
						</tr>
					</tfoot>
				</table>
				<dl className="report-measures">
					<div>
						<dt>Water gap between districts</dt>
						<dd data-field="waterGap">
							{report.waterGapPoints} percentage points
							<span className="report-change">
								{change(report.waterGapPoints, previous?.waterGapPoints, " points from last week")}
							</span>
						</dd>
					</div>
					<div>
						<dt>Permanent town safe water</dt>
						<dd data-field="townWater">
							{report.permanentTownWaterPercent}%
							<span className="report-change">
								{change(report.permanentTownWaterPercent, previous?.permanentTownWaterPercent, " points from last week")}
							</span>
						</dd>
					</div>
				</dl>
				<section className="report-recap" aria-labelledby="report-recap-heading">
					<h3 id="report-recap-heading">Actions this week</h3>
					{report.actionsTaken.length > 0 ? (
						<ul>
							{report.actionsTaken.map((action, index) => (
								<li key={index}>
									{ACTION_LABELS[action.kind]} in {DISTRICT_START[action.district].name}
								</li>
							))}
						</ul>
					) : (
						<p>No actions this week.</p>
					)}
				</section>
				<section className="report-note" aria-labelledby="report-note-heading">
					<h3 id="report-note-heading">What this week shows</h3>
					{weekNotes(report).map((note) => (
						<p key={note}>{note}</p>
					))}
				</section>
				<div className="dialog-actions">
					<button ref={continueButton} type="button" className="primary" onClick={onContinue}>
						Continue
					</button>
				</div>
			</section>
		</div>
	);
}
