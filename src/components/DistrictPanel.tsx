import { projectWeek } from "../game/simulation";
import type { DistrictId, GameState } from "../game/types";
import { tabId } from "./DistrictTabs";

type Props = Readonly<{ state: GameState; selected: DistrictId; panelId: string }>;

const SETTING: Readonly<Record<DistrictId, { label: string; context: string }>> = {
	harbor: {
		label: "Low-lying shore",
		context:
			"Harbor sits lowest by the water, so the flood reached its older pipes and pump first, and no clinic stands within its streets.",
	},
	market: {
		label: "Town center",
		context:
			"Market's central water main partly held through the flood, and one small clinic serves the busy streets around it.",
	},
	ridge: {
		label: "Higher ground",
		context:
			"Ridge stands above the floodline, so its newer water lines stayed mostly intact and its clinic stayed open.",
	},
};

export function DistrictPanel({ state, selected, panelId }: Props) {
	const district = state.districts[selected];
	const result = projectWeek(state).districtResults[selected];
	const { label, context } = SETTING[selected];

	return (
		<section
			className="district-panel"
			role="tabpanel"
			id={panelId}
			aria-labelledby={tabId(selected)}
			tabIndex={0}
		>
			<header className="district-panel-header">
				<h2>{district.name}</h2>
				<p className="district-setting">{label}</p>
			</header>
			<dl className="stat-list">
				<div>
					<dt>Population</dt>
					<dd>{district.population}</dd>
				</div>
				<div>
					<dt>Permanent safe water</dt>
					<dd>{result.permanentWater}%</dd>
				</div>
				<div>
					<dt>Effective water this week</dt>
					<dd>{result.effectiveWater}%</dd>
				</div>
				<div>
					<dt>Sanitation</dt>
					<dd>{result.sanitation}%</dd>
				</div>
				<div>
					<dt>Weekly care capacity</dt>
					<dd>
						{result.careCapacity} {result.careCapacity === 1 ? "case" : "cases"}
					</dd>
				</div>
				<div>
					<dt>Co-design bonus</dt>
					<dd>{district.coDesignBonusPending ? "Ready" : district.coDesignDone ? "Used" : "Not started"}</dd>
				</div>
			</dl>
			<section className="projection" aria-labelledby="projection-heading">
				<h3 id="projection-heading">
					Projected for Week {state.week} <span className="estimate-label">fictional estimates</span>
				</h3>
				<dl className="projection-values">
					<div>
						<dt>New cases</dt>
						<dd>{result.newCases}</dd>
					</div>
					<div>
						<dt>Untreated</dt>
						<dd>{result.untreated}</dd>
					</div>
				</dl>
			</section>
			<p className="district-context">{context}</p>
		</section>
	);
}
