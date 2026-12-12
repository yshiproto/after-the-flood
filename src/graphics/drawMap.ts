import { DISTRICT_IDS, DISTRICT_START } from "../game/config";
import type { District, DistrictId } from "../game/types";
import { PALETTE, PUMPS, SPRITES, polygon, type PumpState, type Sprite } from "./assets";
import { DISTRICT_BANDS, GRID, TILES, districtOf, tileCenter, toScreen, type Point, type Tile } from "./isometric";

export type MapView = Readonly<{ origin: Point; scale: number; dpr: number }>;
export type Landmarks = Readonly<{ pump: PumpState; clinic: boolean }>;
type MapScene = Readonly<{ selected: DistrictId; hovered: Tile | null; landmarks: Readonly<Record<DistrictId, Landmarks>> }>;
type Placement = Readonly<{ tile: Tile; sprite: (landmarks: Landmarks) => Sprite }>;
type Prop = Placement & Readonly<{ district: DistrictId }>;

const PUMP_AFTER_FLOOD: Readonly<Record<DistrictId, PumpState>> = { harbor: "damaged", market: "working", ridge: "working" };

export function landmarksOf(district: District): Landmarks {
	const repaired = district.permanentWater > DISTRICT_START[district.id].permanentWater;
	return {
		pump: repaired ? "repaired" : PUMP_AFTER_FLOOD[district.id],
		clinic: district.baseCareCapacity > 0 || district.treatmentPointBuilt,
	};
}

const STREETS = [
	".hhh=hh.h=h.=.h.",
	".h.h=hhh.=.h=..h",
	".hh.=h.hh=h.=h..",
	".h.h=.hh.=h.=..h",
	".hhh=hh.h=..=h..",
	".h.h=h.h.=hh=.h.",
	"================",
	".hh.=hh.h=.h=h..",
	".hh.=h.h.=h.=..h",
	".h.h=hhh.=..=.h.",
	".hh.=.h..=hh=...",
	"..h.=h.h.=h.=h..",
] as const;

const pump = (landmarks: Landmarks) => PUMPS[landmarks.pump];
const sanitation = () => SPRITES.sanitation;

const LANDMARKS: readonly Placement[] = [
	{ tile: { column: 2, row: 8 }, sprite: pump },
	{ tile: { column: 8, row: 8 }, sprite: pump },
	{ tile: { column: 13, row: 7 }, sprite: pump },
	{ tile: { column: 3, row: 10 }, sprite: sanitation },
	{ tile: { column: 7, row: 10 }, sprite: sanitation },
	{ tile: { column: 14, row: 10 }, sprite: sanitation },
];

const CLINIC_SITES: readonly Tile[] = [
	{ column: 2, row: 4 },
	{ column: 8, row: 4 },
	{ column: 13, row: 4 },
];

const cell = ({ column, row }: Tile) => STREETS[row]?.[column];
const depth = ({ column, row }: Tile) => column + row;
const sameTile = (a: Tile, b: Tile) => a.column === b.column && a.row === b.row;

const PROPS: readonly Prop[] = [
	...TILES.filter((tile) => cell(tile) === "h" && !LANDMARKS.some((landmark) => sameTile(landmark.tile, tile))).map(
		(tile): Placement => ({
			tile,
			sprite: CLINIC_SITES.some((site) => sameTile(site, tile))
				? (landmarks) => (landmarks.clinic ? SPRITES.clinic : SPRITES.house)
				: () => SPRITES.house,
		}),
	),
	...LANDMARKS,
]
	.map((placement) => ({ ...placement, district: districtOf(placement.tile.column) }))
	.sort((a, b) => depth(a.tile) - depth(b.tile));

type TileRect = Readonly<{ columns: readonly [number, number]; rows: readonly [number, number] }>;

const tileRect = ({ column, row }: Tile): TileRect => ({ columns: [column, column + 1], rows: [row, row + 1] });

function roadRects(halfWidth: number): readonly TileRect[] {
	const isRoad = (column: number, row: number) => cell({ column, row }) === "=";
	return TILES.filter(({ column, row }) => isRoad(column, row)).flatMap(({ column, row }) => {
		const rects: TileRect[] = [];
		if (isRoad(column - 1, row) || isRoad(column + 1, row)) {
			rects.push({ columns: [column, column + 1], rows: [row + 0.5 - halfWidth, row + 0.5 + halfWidth] });
		}
		if (isRoad(column, row - 1) || isRoad(column, row + 1)) {
			rects.push({ columns: [column + 0.5 - halfWidth, column + 0.5 + halfWidth], rows: [row, row + 1] });
		}
		return rects;
	});
}

const CURBS = roadRects(0.26);
const ROADS = roadRects(0.2);
const ALL_TILES = TILES.map(tileRect);
const GROUND = DISTRICT_IDS.flatMap((id) =>
	PALETTE.ground[id].map((fill, parity) => ({
		fill,
		rects: TILES.filter(({ column, row }) => districtOf(column) === id && (column + row) % 2 === parity).map(tileRect),
	})),
);

const SLAB_DEPTH = 8;
const SEA_WIDTH = 1.6;
const LABEL_ROW = -1.6;

const BOUNDS = {
	left: toScreen(-SEA_WIDTH, GRID.rows).x - 8,
	right: toScreen(GRID.columns, 0).x + 28,
	top: -6,
	bottom: toScreen(GRID.columns, GRID.rows).y + SLAB_DEPTH + 6,
};

export function fitMap(width: number, height: number, dpr: number): MapView {
	const boundsWidth = BOUNDS.right - BOUNDS.left;
	const boundsHeight = BOUNDS.bottom - BOUNDS.top;
	const scale = Math.min(1, width / boundsWidth, height / boundsHeight);
	return {
		origin: {
			x: Math.round((width / scale - boundsWidth) / 2 - BOUNDS.left),
			y: Math.round((height / scale - boundsHeight) / 2 - BOUNDS.top),
		},
		scale,
		dpr,
	};
}

function projectRect({ columns: [c0, c1], rows: [r0, r1] }: TileRect, origin: Point): Point[] {
	return [toScreen(c0, r0, origin), toScreen(c1, r0, origin), toScreen(c1, r1, origin), toScreen(c0, r1, origin)];
}

function tracePath(ctx: CanvasRenderingContext2D, rects: readonly TileRect[], origin: Point) {
	ctx.beginPath();
	for (const rect of rects) {
		const [first, ...rest] = projectRect(rect, origin);
		if (!first) continue;
		ctx.moveTo(first.x, first.y);
		for (const { x, y } of rest) ctx.lineTo(x, y);
		ctx.closePath();
	}
}

function drawGround(ctx: CanvasRenderingContext2D, origin: Point) {
	const leftCorner = toScreen(0, GRID.rows, origin);
	const bottomCorner = toScreen(GRID.columns, GRID.rows, origin);
	const rightCorner = toScreen(GRID.columns, 0, origin);
	const drop = (p: Point) => ({ x: p.x, y: p.y + SLAB_DEPTH });
	polygon(ctx, [leftCorner, bottomCorner, drop(bottomCorner), drop(leftCorner)], PALETTE.slabFront);
	polygon(ctx, [bottomCorner, rightCorner, drop(rightCorner), drop(bottomCorner)], PALETTE.slabSide);

	for (const { fill, rects } of GROUND) {
		tracePath(ctx, rects, origin);
		ctx.fillStyle = fill;
		ctx.fill();
	}
	tracePath(ctx, ALL_TILES, origin);
	ctx.strokeStyle = PALETTE.gridLine;
	ctx.lineWidth = 1;
	ctx.stroke();

	ctx.beginPath();
	for (const id of DISTRICT_IDS.slice(1)) {
		const from = toScreen(DISTRICT_BANDS[id].first, 0, origin);
		const to = toScreen(DISTRICT_BANDS[id].first, GRID.rows, origin);
		ctx.moveTo(from.x, from.y);
		ctx.lineTo(to.x, to.y);
	}
	ctx.strokeStyle = PALETTE.bandEdge;
	ctx.lineWidth = 2;
	ctx.stroke();
}

function drawRoads(ctx: CanvasRenderingContext2D, origin: Point) {
	tracePath(ctx, CURBS, origin);
	ctx.fillStyle = PALETTE.roadEdge;
	ctx.fill();
	tracePath(ctx, ROADS, origin);
	ctx.fillStyle = PALETTE.road;
	ctx.fill();
}

function drawShoreline(ctx: CanvasRenderingContext2D, origin: Point) {
	polygon(ctx, projectRect({ columns: [-SEA_WIDTH, 0], rows: [0, GRID.rows] }, origin), PALETTE.sea);
	ctx.beginPath();
	for (let wave = 0; wave < 8; wave++) {
		const column = wave % 2 === 0 ? -0.55 : -1.1;
		const start = toScreen(column, 0.6 + wave * 1.4, origin);
		const end = toScreen(column, 1.1 + wave * 1.4, origin);
		ctx.moveTo(start.x, start.y);
		ctx.lineTo(end.x, end.y);
	}
	ctx.strokeStyle = PALETTE.wave;
	ctx.lineWidth = 1.5;
	ctx.stroke();
	const shoreTop = toScreen(0, 0, origin);
	const shoreBottom = toScreen(0, GRID.rows, origin);
	ctx.beginPath();
	ctx.moveTo(shoreTop.x, shoreTop.y);
	ctx.lineTo(shoreBottom.x, shoreBottom.y);
	ctx.strokeStyle = PALETTE.foam;
	ctx.lineWidth = 3;
	ctx.stroke();
}

function drawLabels(ctx: CanvasRenderingContext2D, origin: Point, selected: DistrictId) {
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	for (const id of DISTRICT_IDS) {
		const { first, last } = DISTRICT_BANDS[id];
		const at = toScreen((first + last + 1) / 2, LABEL_ROW, origin);
		const text = DISTRICT_START[id].name.toUpperCase();
		ctx.font = `${id === selected ? 700 : 600} 12px system-ui, -apple-system, "Segoe UI", sans-serif`;
		const width = ctx.measureText(text).width + 18;
		ctx.fillStyle = id === selected ? PALETTE.labelSelected : PALETTE.labelFill;
		ctx.beginPath();
		ctx.roundRect(at.x - width / 2, at.y - 10, width, 20, 10);
		ctx.fill();
		ctx.fillStyle = PALETTE.labelText;
		ctx.fillText(text, at.x, at.y + 0.5);
	}
}

function drawSelection(ctx: CanvasRenderingContext2D, origin: Point, selected: DistrictId) {
	const { first, last } = DISTRICT_BANDS[selected];
	polygon(ctx, projectRect({ columns: [first, last + 1], rows: [0, GRID.rows] }, origin), PALETTE.selectedTint);
	ctx.lineJoin = "round";
	ctx.strokeStyle = PALETTE.outlineShadow;
	ctx.lineWidth = 6;
	ctx.stroke();
	ctx.strokeStyle = PALETTE.outline;
	ctx.lineWidth = 2.5;
	ctx.stroke();
}

function drawHover(ctx: CanvasRenderingContext2D, origin: Point, tile: Tile) {
	polygon(ctx, projectRect(tileRect(tile), origin), PALETTE.hoverFill);
	ctx.strokeStyle = PALETTE.hoverEdge;
	ctx.lineWidth = 2;
	ctx.stroke();
}

export function drawMap(ctx: CanvasRenderingContext2D, { origin, scale, dpr }: MapView, scene: MapScene) {
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
	ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
	drawGround(ctx, origin);
	drawRoads(ctx, origin);
	drawShoreline(ctx, origin);
	for (const { tile, district, sprite } of PROPS) {
		sprite(scene.landmarks[district])(ctx, tileCenter(tile, origin));
	}
	drawLabels(ctx, origin, scene.selected);
	drawSelection(ctx, origin, scene.selected);
	if (scene.hovered) drawHover(ctx, origin, scene.hovered);
}
