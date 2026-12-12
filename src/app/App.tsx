import { useRef, useState } from "react";
import { DebugPanel } from "../components/DebugPanel";
import { DistrictPanel } from "../components/DistrictPanel";
import { DistrictTabs } from "../components/DistrictTabs";
import { GameMap, type MapHandle } from "../components/GameMap";
import { CAMPAIGN } from "../game/config";
import { createInitialState } from "../game/initialState";
import type { DistrictId } from "../game/types";
import "../styles/tokens.css";
import "../styles/app.css";

const DISTRICT_PANEL_ID = "district-panel";
const DEBUG = new URLSearchParams(window.location.search).get("debug") === "1";

export function App() {
	const [state] = useState(createInitialState);
	const [selected, setSelected] = useState<DistrictId>("harbor");
	const map = useRef<MapHandle>(null);

	return (
		<div className="app">
			<header className="app-header">
				<h1>After the Flood</h1>
				<p>
					Week {state.week} of {CAMPAIGN.weeks}. Select a district on the map or with the tabs.
				</p>
			</header>
			<main className="game-layout">
				<GameMap ref={map} selected={selected} onSelect={setSelected} />
				<aside className="side-panel" aria-label="Selected district">
					<DistrictTabs selected={selected} onSelect={setSelected} panelId={DISTRICT_PANEL_ID} />
					<DistrictPanel state={state} selected={selected} panelId={DISTRICT_PANEL_ID} />
				</aside>
				{DEBUG && <DebugPanel state={state} selected={selected} map={map} />}
			</main>
		</div>
	);
}
