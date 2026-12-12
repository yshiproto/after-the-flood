import { DISTRICT_IDS, DISTRICT_START } from "../game/config";
import type { District, DistrictId } from "../game/types";
import { PALETTE, PUMPS, SPRITES, drawBuilding, drawProp, polygon, type PumpState } from "./assets";
import type { Geography, ParcelKind } from "./geography";
import { DISTRICT_BANDS, GRID, TILES, districtOf, toScreen, type Point, type Tile } from "./isometric";
import type { Resident } from "./residents";

export type MapView = Readonly<{ origin: Point; scale: number; dpr: number }>;
export type Landmarks = Readonly<{ pump: PumpState; clinic: boolean }>;
type MapScene = Readonly<{ selected: DistrictId; hovered: Tile | null; landmarks: Readonly<Record<DistrictId, Landmarks>> }>;

const PUMP_AFTER_FLOOD: Readonly<Record<DistrictId, PumpState>> = { harbor: "damaged", market: "working", ridge: "working" };
const SEA_WIDTH = 1.6;
const LABEL_ROW = -1.6;
const PARCEL_COLORS: Readonly<Record<ParcelKind, string>> = {
	"road-row": "#b1a99a",
	"road-column": "#b1a99a",
	sidewalk: "#d5c5a6",
	yard: "#c6ad81",
	cropland: "#8eab77",
	beach: "#e4c99f",
	sea: "#6193a9",
	block: "#c6a780",
};

export function landmarksOf(district: District): Landmarks {
	const repaired = district.permanentWater > DISTRICT_START[district.id].permanentWater;
	return {
		pump: repaired ? "repaired" : PUMP_AFTER_FLOOD[district.id],
		clinic: district.baseCareCapacity > 0 || district.treatmentPointBuilt,
	};
}

function heightAt(geography: Geography, tile: Tile): number {
	return geography.heights[tile.row * GRID.columns + tile.column] ?? 0;
}

function tileCorners(tile: Tile, origin: Point, height: number): Point[] {
	const { column, row } = tile;
	return [
		toScreen(column, row, origin),
		toScreen(column + 1, row, origin),
		toScreen(column + 1, row + 1, origin),
		toScreen(column, row + 1, origin),
	].map(({ x, y }) => ({ x, y: y - height }));
}

function drawParcel(ctx: CanvasRenderingContext2D, tile: Tile, kind: ParcelKind, origin: Point, geography: Geography) {
	const height = heightAt(geography, tile);
	const corners = tileCorners(tile, origin, height);
	const below = tile.column < GRID.columns - 1 ? heightAt(geography, { column: tile.column + 1, row: tile.row }) : -8;
	const right = tile.row < GRID.rows - 1 ? heightAt(geography, { column: tile.column, row: tile.row + 1 }) : -8;
	if (height > below) {
		const p = corners[1]!;
		const q = corners[2]!;
		polygon(ctx, [p, q, { x: q.x, y: q.y + height - below }, { x: p.x, y: p.y + height - below }], "#846b52");
	}
	if (height > right) {
		const p = corners[2]!;
		const q = corners[3]!;
		polygon(ctx, [p, q, { x: q.x, y: q.y + height - right }, { x: p.x, y: p.y + height - right }], "#9a7856");
	}
	const id = districtOf(tile.column);
	const fill = kind === "block" || kind === "yard" ? PALETTE.ground[id][(tile.column + tile.row) % 2 === 0 ? 0 : 1] : PARCEL_COLORS[kind];
	polygon(ctx, corners, fill, PALETTE.gridLine);
	if (kind === "road-row" || kind === "road-column") {
		const [a, b, c, d] = corners;
		if (!a || !b || !c || !d) return;
		const middle = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 };
		const compact = (p: Point) => ({ x: middle.x + (p.x - middle.x) * 0.8, y: middle.y + (p.y - middle.y) * 0.8 });
		polygon(ctx, [compact(a), compact(b), compact(c), compact(d)], PARCEL_COLORS["road-row"]);
	} else if (kind === "cropland") {
		const middle = toScreen(tile.column + 0.5, tile.row + 0.5, origin);
		ctx.strokeStyle = "#587a53";
		ctx.lineWidth = 1.2;
		for (let i = -1; i <= 1; i++) {
			ctx.beginPath();
			ctx.moveTo(middle.x - 8, middle.y - height + i * 3);
			ctx.lineTo(middle.x + 8, middle.y - height + i * 3);
			ctx.stroke();
		}
	}
}

function drawShoreline(ctx: CanvasRenderingContext2D, origin: Point) {
	polygon(ctx, [
		toScreen(-SEA_WIDTH, 0, origin), toScreen(0, 0, origin),
		toScreen(0, GRID.rows, origin), toScreen(-SEA_WIDTH, GRID.rows, origin),
	], PALETTE.sea);
	ctx.strokeStyle = PALETTE.foam;
	ctx.lineWidth = 2;
	for (let row = 1; row < GRID.rows; row += 2) {
		const point = toScreen(-0.5, row, origin);
		ctx.beginPath();
		ctx.moveTo(point.x - 7, point.y);
		ctx.lineTo(point.x + 6, point.y + 2);
		ctx.stroke();
	}
}

function drawLandmarks(ctx: CanvasRenderingContext2D, origin: Point, geography: Geography, landmarks: MapScene["landmarks"]) {
	for (const { tile, kind } of geography.landmarks) {
		const id = districtOf(tile.column);
		const ground = toScreen(tile.column + 0.5, tile.row + 0.5, origin);
		const at = { x: ground.x, y: ground.y - heightAt(geography, tile) };
		if (kind === "pump") PUMPS[landmarks[id].pump](ctx, at);
		else if (kind === "sanitation") SPRITES.sanitation(ctx, at);
		else (landmarks[id].clinic ? SPRITES.clinic : SPRITES.house)(ctx, at);
	}
}

function drawProps(ctx: CanvasRenderingContext2D, origin: Point, geography: Geography, landmarks: MapScene["landmarks"]) {
	for (const { tile, kind } of geography.props) {
		if (kind === "sandbags" && landmarks.harbor.pump !== "damaged") continue;
		const top = toScreen(tile.column + 0.5, tile.row + 0.5, origin);
		drawProp(ctx, { x: top.x, y: top.y - heightAt(geography, tile) }, kind);
	}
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

function drawSelection(ctx: CanvasRenderingContext2D, origin: Point, selected: DistrictId, geography: Geography) {
	const { first, last } = DISTRICT_BANDS[selected];
	for (const tile of TILES) {
		if (tile.column >= first && tile.column <= last) {
			polygon(ctx, tileCorners(tile, origin, heightAt(geography, tile)), PALETTE.selectedTint);
		}
	}
	ctx.beginPath();
	for (const tile of TILES) {
		if (tile.column < first || tile.column > last) continue;
		const [a, b, c, d] = tileCorners(tile, origin, heightAt(geography, tile));
		if (!a || !b || !c || !d) continue;
		if (tile.column === first) { ctx.moveTo(d.x, d.y); ctx.lineTo(a.x, a.y); }
		if (tile.column === last) { ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); }
		if (tile.row === 0) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
		if (tile.row === GRID.rows - 1) { ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); }
	}
	ctx.strokeStyle = PALETTE.outlineShadow;
	ctx.lineWidth = 4;
	ctx.stroke();
	ctx.strokeStyle = PALETTE.outline;
	ctx.lineWidth = 1.5;
	ctx.stroke();
}

export function drawStaticMap(ctx: CanvasRenderingContext2D, { origin, scale, dpr }: MapView, landmarks: MapScene["landmarks"], geography: Geography) {
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
	ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
	drawShoreline(ctx, origin);
	for (const { tile, kind } of geography.parcels) drawParcel(ctx, tile, kind, origin, geography);
	for (const site of geography.buildings) {
		const { tile } = site;
		const ground = toScreen(tile.column + 0.5, tile.row + 0.5, origin);
		drawBuilding(ctx, { x: ground.x, y: ground.y - heightAt(geography, tile) }, site, scale, tile.column < 6 && tile.row >= 7 && landmarks.harbor.pump === "damaged");
	}
	drawProps(ctx, origin, geography, landmarks);
	drawLandmarks(ctx, origin, geography, landmarks);
}

const SKIN = ["#5a3928", "#86563a", "#ad7652", "#cf9b70", "#e3b88b"] as const;
const SHIRTS = ["#406a78", "#7b674a", "#9b5448", "#5c7158", "#807193"] as const;

export function drawDynamicMap(
	ctx: CanvasRenderingContext2D,
	{ origin, scale, dpr }: MapView,
	geography: Geography,
	districts: Readonly<Record<DistrictId, District>>,
	residents: readonly Resident[],
	elapsed: number,
) {
	ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
	const wet = Math.round(geography.floodplain.length * Math.max(0, 100 - districts.harbor.permanentWater) / 80);
	for (let index = 0; index < wet; index++) {
		const tile = geography.floodplain[index];
		if (!tile) continue;
		const point = toScreen(tile.column + 0.5, tile.row + 0.5, origin);
		const y = point.y - heightAt(geography, tile) + 4;
		ctx.fillStyle = "rgba(58, 124, 155, 0.48)";
		ctx.beginPath();
		ctx.ellipse(point.x, y, 11, 3, 0, 0, Math.PI * 2);
		ctx.fill();
	}
	for (const resident of residents) {
		const walk = resident.pose === "walking" ? Math.sin(elapsed * 0.0015 + resident.phase * Math.PI * 2) : 0;
		const tile = { column: Math.floor(resident.at.x), row: Math.floor(resident.at.y) };
		const at = toScreen(resident.at.x + walk * 0.17, resident.at.y, origin);
		const x = at.x;
		const y = at.y - heightAt(geography, tile);
		ctx.fillStyle = "rgba(42, 38, 34, 0.28)";
		ctx.beginPath();
		ctx.ellipse(x, y + 1, 4, 1.5, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = SHIRTS[resident.shirt % SHIRTS.length]!;
		ctx.fillRect(x - 2, y - 10, 4, 6);
		ctx.fillStyle = SKIN[resident.id % SKIN.length]!;
		ctx.beginPath();
		ctx.arc(x, y - 12, 2.3, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = "#3c3733";
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.moveTo(x - 1, y - 4);
		ctx.lineTo(x - 1 + walk * 2, y);
		ctx.moveTo(x + 1, y - 4);
		ctx.lineTo(x + 1 - walk * 2, y);
		ctx.stroke();
		if (resident.pose === "carrying") {
			ctx.fillStyle = "#9caba7";
			ctx.fillRect(x + 3, y - 7, 3, 4);
		}
	}
}

export function drawMapOverlay(ctx: CanvasRenderingContext2D, { origin, scale, dpr }: MapView, scene: Pick<MapScene, "selected" | "hovered">, geography: Geography) {
	ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
	drawLabels(ctx, origin, scene.selected);
	drawSelection(ctx, origin, scene.selected, geography);
	if (scene.hovered) {
		polygon(ctx, tileCorners(scene.hovered, origin, heightAt(geography, scene.hovered)), PALETTE.hoverFill, PALETTE.hoverEdge);
	}
}
