import { useEffect } from "react";
import type { RefObject } from "react";
import { getLastSaveMs } from "../app/useGame";
import { DISTRICT_IDS } from "../game/config";
import type { DistrictId, GameState } from "../game/types";
import type { Camera } from "../graphics/camera";
import type { Point } from "../graphics/isometric";
import type { MapHandle } from "./GameMap";

export type AtfDebug = Readonly<{
	state: GameState;
	selected: DistrictId;
	firstDrawMs: number | null;
	lastSaveMs: number | null;
	redraw: (draws: number) => number;
	tileCenter: (column: number, row: number) => Point | null;
	camera: Camera | null;
	staticRebuilds: () => number;
	queues: Readonly<Record<DistrictId, number>>;
}>;

declare global {
	interface Window {
		__atf?: AtfDebug;
	}
}

type Props = Readonly<{ state: GameState; selected: DistrictId; map: RefObject<MapHandle | null> }>;

const FIELDS = [
	"population",
	"permanentWater",
	"sanitation",
	"baseCareCapacity",
	"newTreatmentCapacity",
	"exposureMultiplier",
	"temporaryWater",
	"temporaryORSCapacity",
	"treatmentPointBuilt",
	"coDesignDone",
	"coDesignBonusPending",
] as const;

export function DebugPanel({ state, selected, map }: Props) {
	useEffect(() => {
		window.__atf = Object.freeze({
			get state() {
				return structuredClone(state);
			},
			selected,
			get firstDrawMs() {
				return map.current?.firstDrawMs() ?? null;
			},
			get lastSaveMs() {
				return getLastSaveMs();
			},
			redraw: (draws: number) => map.current?.redraw(draws) ?? NaN,
			tileCenter: (column: number, row: number) => map.current?.tileCenterInViewport(column, row) ?? null,
			get camera() {
				return map.current?.camera() ?? null;
			},
			staticRebuilds: () => map.current?.staticRebuilds() ?? 0,
			get queues() {
				return map.current?.queues() ?? { harbor: 0, market: 0, ridge: 0 };
			},
		});
		return () => {
			delete window.__atf;
		};
	}, [state, selected, map]);

	return (
		<section className="debug-panel" aria-labelledby="debug-heading">
			<h2 id="debug-heading">Debug: raw district state</h2>
			<table>
				<thead>
					<tr>
						<th scope="col">Field</th>
						{DISTRICT_IDS.map((id) => (
							<th key={id} scope="col">
								{id}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{FIELDS.map((field) => (
						<tr key={field}>
							<th scope="row">{field}</th>
							{DISTRICT_IDS.map((id) => (
								<td key={id} data-district={id} data-field={field}>
									{String(state.districts[id][field])}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</section>
	);
}
