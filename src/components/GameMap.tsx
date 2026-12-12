import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type Ref } from "react";
import { flushSync } from "react-dom";
import { DISTRICT_IDS, DISTRICT_START } from "../game/config";
import type { District, DistrictId } from "../game/types";
import type { PumpState } from "../graphics/assets";
import { clampCamera, fitCamera, panBy, zoomAround, type Camera } from "../graphics/camera";
import { drawDynamicMap, drawMapOverlay, drawStaticMap, type Landmarks, type MapView } from "../graphics/drawMap";
import { TOWN_GEOGRAPHY } from "../graphics/geography";
import { GRID, districtOf, screenToTile, tileToScreen, type Point, type Tile } from "../graphics/isometric";
import { residentsOf } from "../graphics/residents";

export type MapHandle = Readonly<{
	redraw: (draws: number) => number;
	firstDrawMs: () => number | null;
	staticRebuilds: () => number;
	camera: () => Camera | null;
	queues: () => Readonly<Record<DistrictId, number>>;
	tileCenterInViewport: (column: number, row: number) => Point | null;
}>;

type Props = Readonly<{
	selected: DistrictId;
	landmarks: Readonly<Record<DistrictId, Landmarks>>;
	districts: Readonly<Record<DistrictId, District>>;
	onSelect: (district: DistrictId) => void;
	ref?: Ref<MapHandle>;
}>;

type Size = Readonly<{ width: number; height: number; dpr: number }>;
type Cache = { canvas: HTMLCanvasElement; key: string; rebuilds: number };
type Drag = { x: number; y: number; moved: boolean };

const PUMP_TEXT: Readonly<Record<PumpState, string>> = {
	damaged: "flood-damaged pump",
	working: "working pump",
	repaired: "repaired pump",
};

export function GameMap({ selected, landmarks, districts, onSelect, ref }: Props) {
	const frameRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const cache = useRef<Cache | null>(null);
	const firstDrawRef = useRef<number | null>(null);
	const drag = useRef<Drag | null>(null);
	const dragged = useRef(false);
	const [size, setSize] = useState<Size | null>(null);
	const [camera, setCamera] = useState<Camera | null>(null);
	const [hovered, setHovered] = useState<Tile | null>(null);
	const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
	const residents = useMemo(() => DISTRICT_IDS.flatMap((id) => residentsOf(districts[id])), [districts]);
	const view: MapView | null = size && camera && {
		origin: { x: camera.offsetX / camera.zoom, y: camera.offsetY / camera.zoom },
		scale: camera.zoom,
		dpr: size.dpr,
	};

	useLayoutEffect(() => {
		const frame = frameRef.current;
		if (!frame) return;
		const observer = new ResizeObserver((entries) => {
			for (const { contentRect } of entries) {
				const next = { width: contentRect.width, height: contentRect.height, dpr: window.devicePixelRatio || 1 };
				flushSync(() => {
					setSize((prev) =>
						prev?.width === next.width && prev.height === next.height && prev.dpr === next.dpr ? prev : next,
					);
					setCamera((prev) => prev ? clampCamera(prev, next) : fitCamera(next));
				});
			}
		});
		observer.observe(frame);
		let resolution = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
		const onResolutionChange = () => {
			setSize((prev) => prev && { ...prev, dpr: window.devicePixelRatio || 1 });
			resolution.removeEventListener("change", onResolutionChange);
			resolution = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
			resolution.addEventListener("change", onResolutionChange);
		};
		resolution.addEventListener("change", onResolutionChange);
		return () => {
			observer.disconnect();
			resolution.removeEventListener("change", onResolutionChange);
		};
	}, []);

	useEffect(() => {
		const media = window.matchMedia("(prefers-reduced-motion: reduce)");
		const update = () => setReducedMotion(media.matches);
		media.addEventListener("change", update);
		return () => media.removeEventListener("change", update);
	}, []);

	const draw = (elapsed = 0) => {
		const ctx = canvasRef.current?.getContext("2d");
		if (!ctx || !view || !camera || !size) return null;
		const start = performance.now();
		if (!cache.current) cache.current = { canvas: document.createElement("canvas"), key: "", rebuilds: 0 };
		const staticLayer = cache.current;
		const key = [
			camera.zoom, camera.offsetX, camera.offsetY, size.width, size.height, size.dpr,
			...DISTRICT_IDS.flatMap((id) => [landmarks[id].pump, landmarks[id].clinic]),
		].join(",");
		if (staticLayer.key !== key) {
			staticLayer.canvas.width = ctx.canvas.width;
			staticLayer.canvas.height = ctx.canvas.height;
			const offscreen = staticLayer.canvas.getContext("2d");
			if (offscreen) drawStaticMap(offscreen, view, landmarks, TOWN_GEOGRAPHY);
			staticLayer.key = key;
			staticLayer.rebuilds++;
		}
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.drawImage(staticLayer.canvas, 0, 0);
		drawDynamicMap(ctx, view, TOWN_GEOGRAPHY, districts, residents, elapsed);
		drawMapOverlay(ctx, view, { selected, hovered }, TOWN_GEOGRAPHY);
		return performance.now() - start;
	};

	useLayoutEffect(() => {
		if (draw() !== null) firstDrawRef.current ??= performance.now();
	});
	useEffect(() => {
		if (reducedMotion) return;
		let frame = 0;
		const animate = (time: number) => {
			draw(time);
			frame = requestAnimationFrame(animate);
		};
		frame = requestAnimationFrame(animate);
		return () => cancelAnimationFrame(frame);
	});


	useImperativeHandle(ref, () => ({
		redraw: (draws) => {
			const times = Array.from({ length: draws }, draw)
				.filter((ms) => ms !== null)
				.sort((a, b) => a - b);
			const mid = Math.floor(times.length / 2);
			return times.length % 2 === 1 ? (times[mid] ?? NaN) : ((times[mid - 1] ?? NaN) + (times[mid] ?? NaN)) / 2;
		},
		firstDrawMs: () => firstDrawRef.current,
		staticRebuilds: () => cache.current?.rebuilds ?? 0,
		camera: () => camera && { ...camera },
		queues: () => Object.fromEntries(DISTRICT_IDS.map((id) => [id, residents.filter((r) => r.district === id && r.pose !== "walking").length])) as Record<DistrictId, number>,
		tileCenterInViewport: (column, row) => {
			const bounds = canvasRef.current?.getBoundingClientRect();
			if (!bounds || !camera) return null;
			const tile = { column, row };
			const top = tileToScreen(tile, TOWN_GEOGRAPHY.heights[row * GRID.columns + column] ?? 0, camera);
			return { x: bounds.left + top.x, y: bounds.top + top.y + GRID.tileHeight * camera.zoom / 2 };
		},
	}));

	const tileAt = (event: MouseEvent<HTMLCanvasElement>) => {
		if (!camera) return null;
		const bounds = event.currentTarget.getBoundingClientRect();
		return screenToTile({ x: event.clientX - bounds.left, y: event.clientY - bounds.top }, camera, TOWN_GEOGRAPHY.heights);
	};

	const tooltip = hovered && camera
		? tileToScreen(hovered, TOWN_GEOGRAPHY.heights[hovered.row * GRID.columns + hovered.column] ?? 0, camera)
		: null;

	return (
		<div ref={frameRef} className="map-frame">
			<canvas
				ref={canvasRef}
				className={hovered ? "map-canvas is-over-tile" : "map-canvas"}
				width={size ? Math.round(size.width * size.dpr) : 0}
				height={size ? Math.round(size.height * size.dpr) : 0}
				style={size ? { width: size.width, height: size.height } : undefined}
				role="img"
				tabIndex={0}
				aria-label={[
					`Town map of Harbor, Market, and Ridge. ${DISTRICT_START[selected].name} is selected. Use arrow keys to pan, plus or minus to zoom, and zero to fit.`,
					...DISTRICT_IDS.map(
						(id) =>
							`${DISTRICT_START[id].name}: ${PUMP_TEXT[landmarks[id].pump]}, ${landmarks[id].clinic ? "clinic" : "no clinic"}.`,
					),
				].join(" ")}
				onWheel={(event) => {
					if (!camera) return;
					event.preventDefault();
					const bounds = event.currentTarget.getBoundingClientRect();
					setCamera(zoomAround(camera, { x: event.clientX - bounds.left, y: event.clientY - bounds.top }, Math.exp(-event.deltaY * 0.001)));
				}}
				onKeyDown={(event) => {
					if (!camera) return;
					const steps: Record<string, readonly [number, number]> = {
						ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40],
					};
					if (event.key in steps) {
						event.preventDefault();
						const [dx, dy] = steps[event.key]!;
						setCamera(panBy(camera, dx, dy));
					} else if (event.key === "+" || event.key === "=" || event.key === "-") {
						event.preventDefault();
						setCamera(zoomAround(camera, { x: camera.width / 2, y: camera.height / 2 }, event.key === "-" ? 0.8 : 1.25));
					} else if (event.key === "0") {
						event.preventDefault();
						setCamera(fitCamera(camera));
					}
				}}
				onPointerDown={(event) => {
					drag.current = { x: event.clientX, y: event.clientY, moved: false };
					event.currentTarget.setPointerCapture(event.pointerId);
				}}
				onPointerMove={(event) => {
					if (drag.current && camera) {
						const dx = event.clientX - drag.current.x;
						const dy = event.clientY - drag.current.y;
						if (Math.abs(dx) + Math.abs(dy) > 2) drag.current.moved = true;
						drag.current.x = event.clientX;
						drag.current.y = event.clientY;
						if (drag.current.moved) setCamera(panBy(camera, dx, dy));
						return;
					}
					const tile = tileAt(event);
					setHovered((prev) => (prev?.column === tile?.column && prev?.row === tile?.row ? prev : tile));
				}}
				onPointerUp={() => {
					dragged.current = drag.current?.moved ?? false;
					drag.current = null;
				}}
				onPointerLeave={() => setHovered(null)}
				onClick={(event) => {
					if (dragged.current) {
						dragged.current = false;
						return;
					}
					const tile = tileAt(event);
					if (tile) onSelect(districtOf(tile.column));
				}}
			/>
			{hovered && tooltip && (
				<div className="map-tooltip" style={{ left: tooltip.x, top: tooltip.y + GRID.tileHeight * (camera?.zoom ?? 1) / 2 }}>
					<strong>{DISTRICT_START[districtOf(hovered.column)].name}</strong>
					<span>Tile {hovered.column}, {hovered.row}</span>
				</div>
			)}
		</div>
	);
}
