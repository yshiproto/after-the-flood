import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ActionPanel } from "../components/ActionPanel";
import { DebugPanel } from "../components/DebugPanel";
import { DistrictPanel, hasClinic } from "../components/DistrictPanel";
import { DistrictTabs } from "../components/DistrictTabs";
import { EndWeekBar } from "../components/EndWeekBar";
import { EventLog } from "../components/EventLog";
import { GameMap, type MapHandle } from "../components/GameMap";
import { Results } from "../components/Results";
import { TopBar } from "../components/TopBar";
import { WeekReport } from "../components/WeekReport";
import { mapDistricts } from "../game/config";
import type { DistrictId } from "../game/types";
import { useGame } from "./useGame";
import "../styles/tokens.css";
import "../styles/app.css";

const DISTRICT_PANEL_ID = "district-panel";
const DEBUG = new URLSearchParams(window.location.search).get("debug") === "1";

export function App() {
	const { state, dispatch } = useGame();
	const [selected, setSelected] = useState<DistrictId>("harbor");
	const map = useRef<MapHandle>(null);
	const endWeekButton = useRef<HTMLButtonElement>(null);
	const report = state.phase === "report" ? state.history.at(-1) : undefined;

	const returnToPlanning = (command: "continue" | "reset") => {
		flushSync(() => dispatch({ type: command }));
		endWeekButton.current?.focus({ preventScroll: true });
	};

	return (
		<>
			<div className="app" inert={report !== undefined}>
				<TopBar state={state} />
				{state.phase === "results" ? (
					<Results
						state={state}
						onReplay={() => {
							returnToPlanning("reset");
							window.scrollTo(0, 0);
						}}
					/>
				) : (
					<main className="game-layout">
						<div className="map-column">
							<GameMap
								ref={map}
								selected={selected}
								clinics={mapDistricts(state.districts, hasClinic)}
								onSelect={setSelected}
							/>
							<EventLog state={state} />
						</div>
						<aside className="side-panel" aria-label="Selected district">
							<DistrictTabs selected={selected} onSelect={setSelected} panelId={DISTRICT_PANEL_ID} />
							<DistrictPanel state={state} selected={selected} panelId={DISTRICT_PANEL_ID} />
							<ActionPanel
								state={state}
								selected={selected}
								onApply={(kind, district) => dispatch({ type: "act", kind, district })}
							/>
						</aside>
					</main>
				)}
				{DEBUG && <DebugPanel state={state} selected={selected} map={map} />}
				{state.phase === "planning" && (
					<EndWeekBar ref={endWeekButton} state={state} onEndWeek={() => dispatch({ type: "endWeek" })} />
				)}
			</div>
			{report && (
				<WeekReport
					report={report}
					previous={state.history.at(-2)}
					onContinue={() => returnToPlanning("continue")}
				/>
			)}
		</>
	);
}
