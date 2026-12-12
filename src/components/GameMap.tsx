import { useImperativeHandle, useLayoutEffect, useRef, useState, type MouseEvent, type Ref } from "react";
import { flushSync } from "react-dom";
import { DISTRICT_IDS, DISTRICT_START } from "../game/config";
import type { DistrictId } from "../game/types";
import type { PumpState } from "../graphics/assets";
import { drawMap, fitMap, type Landmarks, type MapView } from "../graphics/drawMap";
import { districtOf, tileCenter, toTile, type Point, type Tile } from "../graphics/isometric";

export type MapHandle = Readonly<{
	redraw: (draws: number) => number;
	firstDrawMs: () => number | null;
	tileCenterInViewport: (column: number, row: number) => Point | null;
}>;

type Props = Readonly<{
	selected: DistrictId;
	landmarks: Readonly<Record<DistrictId, Landmarks>>;
	onSelect: (district: DistrictId) => void;
	ref?: Ref<MapHandle>;
}>;

type Size = Readonly<{ width: number; height: number; dpr: number }>;

const PUMP_TEXT: Readonly<Record<PumpState, string>> = {
	damaged: "flood-damaged pump",
	working: "working pump",
	repaired: "repaired pump",
};

export function GameMap({ selected, landmarks, onSelect, ref }: Props) {
	const frameRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const firstDrawRef = useRef<number | null>(null);
	const [size, setSize] = useState<Size | null>(null);
	const [hovered, setHovered] = useState<Tile | null>(null);
	const view: MapView | null = size && fitMap(size.width, size.height, size.dpr);

	useLayoutEffect(() => {
		const frame = frameRef.current;
		if (!frame) return;
		// The observer runs after layout and before paint, so committing here paints the new size in the same frame.
		// contentRect keeps fractional pixels; a canvas rounded up past its frame would grow the frame and fire again.
		const observer = new ResizeObserver((entries) => {
			for (const { contentRect } of entries) {
				const next = { width: contentRect.width, height: contentRect.height, dpr: window.devicePixelRatio || 1 };
				flushSync(() =>
					setSize((prev) =>
						prev?.width === next.width && prev.height === next.height && prev.dpr === next.dpr ? prev : next,
					),
				);
			}
		});
		observer.observe(frame);
		// A device-pixel-ratio change with no CSS size change, such as a move to another display, never reaches ResizeObserver.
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

	const draw = () => {
		const ctx = canvasRef.current?.getContext("2d");
		if (!ctx || !view) return null;
		const start = performance.now();
		drawMap(ctx, view, { selected, hovered, landmarks });
		return performance.now() - start;
	};

	useLayoutEffect(() => {
		if (draw() !== null) firstDrawRef.current ??= performance.now();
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
		tileCenterInViewport: (column, row) => {
			const bounds = canvasRef.current?.getBoundingClientRect();
			if (!bounds || !view) return null;
			const center = tileCenter({ column, row }, view.origin);
			return { x: bounds.left + center.x * view.scale, y: bounds.top + center.y * view.scale };
		},
	}));

	const tileAt = (event: MouseEvent<HTMLCanvasElement>) => {
		if (!view) return null;
		const bounds = event.currentTarget.getBoundingClientRect();
		return toTile((event.clientX - bounds.left) / view.scale, (event.clientY - bounds.top) / view.scale, view.origin);
	};

	const tooltip = hovered && view ? tileCenter(hovered, view.origin) : null;

	return (
		<div ref={frameRef} className="map-frame">
			<canvas
				ref={canvasRef}
				className={hovered ? "map-canvas is-over-tile" : "map-canvas"}
				width={size ? Math.round(size.width * size.dpr) : 0}
				height={size ? Math.round(size.height * size.dpr) : 0}
				style={size ? { width: size.width, height: size.height } : undefined}
				role="img"
				aria-label={[
					`Town map of Harbor, Market, and Ridge. ${DISTRICT_START[selected].name} is selected.`,
					...DISTRICT_IDS.map(
						(id) =>
							`${DISTRICT_START[id].name}: ${PUMP_TEXT[landmarks[id].pump]}, ${landmarks[id].clinic ? "clinic" : "no clinic"}.`,
					),
				].join(" ")}
				onPointerMove={(event) => {
					const tile = tileAt(event);
					setHovered((prev) => (prev?.column === tile?.column && prev?.row === tile?.row ? prev : tile));
				}}
				onPointerLeave={() => setHovered(null)}
				onClick={(event) => {
					const tile = tileAt(event);
					if (tile) onSelect(districtOf(tile.column));
				}}
			/>
			{hovered && tooltip && view && (
				<div className="map-tooltip" style={{ left: tooltip.x * view.scale, top: tooltip.y * view.scale }}>
					<strong>{DISTRICT_START[districtOf(hovered.column)].name}</strong>
					<span>
						Tile {hovered.column}, {hovered.row}
					</span>
				</div>
			)}
		</div>
	);
}
