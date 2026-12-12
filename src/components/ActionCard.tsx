import { ACTION_EXPLANATIONS } from "../content/copy";
import { ACTIONS, canApplyAction, type Durability } from "../game/actions";
import { ACTION_EFFECTS } from "../game/config";
import { projectWeek } from "../game/simulation";
import type { ActionKind, DistrictId, GameState } from "../game/types";
import { ModelExplainerLink } from "./ModelExplainer";

export const ACTION_LABELS: Readonly<Record<ActionKind, string>> = {
	repairWater: "Repair water system",
	improveSanitation: "Improve sanitation",
	treatmentPoint: "Establish treatment point",
	waterDelivery: "Emergency safe-water delivery",
	orsSupplies: "Distribute oral rehydration supplies",
	coDesign: "Co-design with residents",
};

const DURABILITY_LABELS: Readonly<Record<Durability, string>> = {
	permanent: "Permanent",
	temporary: "Temporary",
};

type EffectLine = Readonly<{ read: (state: GameState, district: DistrictId) => number; describe: (change: number) => string }>;

const EFFECT_LINES: readonly EffectLine[] = [
	{ read: (s, d) => s.districts[d].permanentWater, describe: (n) => `+${n} points of permanent safe water` },
	{ read: (s, d) => s.districts[d].sanitation, describe: (n) => `+${n} points of sanitation` },
	{ read: (s, d) => s.districts[d].newTreatmentCapacity, describe: (n) => `+${n} weekly care capacity, permanently` },
	{ read: (s, d) => s.districts[d].temporaryWater, describe: (n) => `+${n} points of safe water this week only` },
	{ read: (s, d) => s.districts[d].temporaryORSCapacity, describe: (n) => `+${n} weekly care capacity this week only` },
	{ read: (s) => s.collaboration, describe: (n) => `+${n} collaboration` },
	{
		read: (s, d) => Number(s.districts[d].coDesignBonusPending),
		describe: () => `+${ACTION_EFFECTS.coDesignBonusPoints} bonus points on the next water or sanitation repair here`,
	},
];

const formatCost = (credits: number, kits: number) =>
	kits > 0 ? `${credits} credits + ${kits} kits` : `${credits} credits`;

function DurabilityIcon({ durability }: Readonly<{ durability: Durability }>) {
	return (
		<svg className="durability-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
			{durability === "permanent" ? (
				<path d="M2 14V7l6-5 6 5v7h-4v-4H6v4z" fill="currentColor" />
			) : (
				<path d="M4 1h8v2l-3 5 3 5v2H4v-2l3-5-3-5z" fill="currentColor" />
			)}
		</svg>
	);
}

type Props = Readonly<{
	kind: ActionKind;
	state: GameState;
	district: DistrictId;
	onApply: (kind: ActionKind) => void;
}>;

function Preview({ kind, state, district }: Omit<Props, "onApply">) {
	const preview = ACTIONS[kind].apply(state, state.districts[district]);
	const effects = EFFECT_LINES.map(({ read, describe }) => {
		const change = read(preview, district) - read(state, district);
		return change > 0 ? describe(change) : null;
	}).filter((line) => line !== null);
	const before = projectWeek(state).districtResults[district];
	const after = projectWeek(preview).districtResults[district];
	const name = state.districts[district].name;

	return (
		<>
			<ul className="action-effects">
				{effects.length > 0 ? effects.map((line) => <li key={line}>{line}</li>) : <li>No change for {name}</li>}
			</ul>
			<p className="action-projection">
				{name} this week: {before.newCases} → {after.newCases} new, {before.untreated} → {after.untreated} untreated{" "}
				<span className="estimate-label">fictional estimates</span> <ModelExplainerLink />
			</p>
		</>
	);
}

export function ActionCard({ kind, state, district, onApply }: Props) {
	const spec = ACTIONS[kind];
	const check = canApplyAction(state, { kind, district });
	const name = state.districts[district].name;
	const reasonId = `action-reason-${kind}`;
	const label = ACTION_LABELS[kind];

	return (
		<li className={check.allowed ? "action-card" : "action-card is-disabled"}>
			<div className="action-card-header">
				<h3>{label}</h3>
				<span className="action-cost">{formatCost(spec.credits, spec.kits)}</span>
			</div>
			<p className={`durability durability-${spec.durability}`}>
				<DurabilityIcon durability={spec.durability} />
				{DURABILITY_LABELS[spec.durability]}
			</p>
			<p className="action-explanation">{ACTION_EXPLANATIONS[kind]}</p>
			<button
				type="button"
				className="action-apply"
				aria-label={`${label} in ${name}: Apply to ${name}`}
				aria-disabled={!check.allowed}
				aria-describedby={check.allowed ? undefined : reasonId}
				onClick={() => {
					if (check.allowed) onApply(kind);
				}}
			>
				Apply to {name}
			</button>
			{check.allowed ? (
				<Preview kind={kind} state={state} district={district} />
			) : (
				<p className="action-reason" id={reasonId}>
					{check.reason}
				</p>
			)}
		</li>
	);
}
