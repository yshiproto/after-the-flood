import { useCallback, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";
import { ActionPanel } from "../components/ActionPanel";
import { DebugPanel } from "../components/DebugPanel";
import { DistrictPanel } from "../components/DistrictPanel";
import { DistrictTabs } from "../components/DistrictTabs";
import { EndWeekBar } from "../components/EndWeekBar";
import { EventLog } from "../components/EventLog";
import { GameMap, type MapHandle } from "../components/GameMap";
import { HelpModal } from "../components/HelpModal";
import { ModelExplainer } from "../components/ModelExplainer";
import { LoadErrorNotice } from "../components/LoadErrorNotice";
import { OverlayOpener, type OverlayKind, type OverlayProps } from "../components/Overlay";
import { Results } from "../components/Results";
import { Sources } from "../components/Sources";
import { TitleScreen } from "../components/TitleScreen";
import { TopBar } from "../components/TopBar";
import { Tutorial } from "../components/Tutorial";
import { WeekReport } from "../components/WeekReport";
import { mapDistricts } from "../game/config";
import { landmarksOf } from "../graphics/drawMap";
import { OPENING } from "../game/narrative";
import { isResumable } from "../game/storage";
import type { DistrictId } from "../game/types";
import { useGame } from "./useGame";
import "../styles/tokens.css";
import "../styles/app.css";
import "../styles/teach.css";

const DISTRICT_PANEL_ID = "district-panel";
const DEBUG = new URLSearchParams(window.location.search).get("debug") === "1";

type Screen = "title" | "game";

type ActiveOverlay = Readonly<{ kind: OverlayKind; opener: HTMLElement | null }>;

const OVERLAYS: Readonly<Record<OverlayKind, ComponentType<OverlayProps>>> = {
	tutorial: Tutorial,
	help: HelpModal,
	explainer: ModelExplainer,
	sources: Sources,
};

export function App() {
	const { state, dispatch, loadFailed } = useGame();
	const [screen, setScreen] = useState<Screen>("title");
	const [overlays, setOverlays] = useState<readonly ActiveOverlay[]>([]);
	const [selected, setSelected] = useState<DistrictId>("harbor");
	const map = useRef<MapHandle>(null);
	const endWeekButton = useRef<HTMLButtonElement>(null);
	const helpButton = useRef<HTMLButtonElement>(null);
	const report = state.phase === "report" ? state.history.at(-1) : undefined;

	const returnToPlanning = (command: "continue" | "reset") => {
		flushSync(() => dispatch({ type: command }));
		endWeekButton.current?.focus({ preventScroll: true });
	};

	const openOverlay = useCallback((kind: OverlayKind, opener: HTMLElement | null) => {
		setOverlays((open) => (open.some((overlay) => overlay.kind === kind) ? open : [...open, { kind, opener }]));
	}, []);
	const focusHelp = useCallback(() => helpButton.current, []);

	const startCampaign = (opener: HTMLElement | null) => {
		setScreen("game");
		openOverlay("tutorial", opener);
	};

	const startNewCampaign = (opener: HTMLElement | null) => {
		dispatch({ type: "reset" });
		startCampaign(opener);
	};

	const continueCampaign = () => {
		flushSync(() => setScreen("game"));
		endWeekButton.current?.focus({ preventScroll: true });
	};

	const overlayLayer = overlays.map(({ kind, opener }) => {
		const Content = OVERLAYS[kind];
		return (
			<Content
				key={kind}
				opener={opener}
				fallbackFocus={focusHelp}
				onClose={() => setOverlays((open) => open.filter((overlay) => overlay.kind !== kind))}
			/>
		);
	});

	if (screen === "title") {
		return (
			<OverlayOpener value={openOverlay}>
				<TitleScreen
					resumable={isResumable(state)}
					onPlay={startCampaign}
					onContinue={continueCampaign}
					onNewCampaign={startNewCampaign}
				/>
				{loadFailed && (
					<LoadErrorNotice onNewGame={() => startNewCampaign(null)} />
				)}
				{overlayLayer}
			</OverlayOpener>
		);
	}

	return (
		<OverlayOpener value={openOverlay}>
			<div className="app" inert={report !== undefined}>
				<TopBar state={state} helpRef={helpButton} />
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
							{state.week === 1 && state.phase === "planning" && <p className="opening-line">{OPENING}</p>}
							<GameMap
								ref={map}
								selected={selected}
								landmarks={mapDistricts(state.districts, landmarksOf)}
								districts={state.districts}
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
			{overlayLayer}
		</OverlayOpener>
	);
}
