import { DISTRICT_IDS } from "../game/config";
import type { DistrictId } from "../game/types";
import type { Camera } from "./camera";

export type Tile = Readonly<{ column: number; row: number }>;
export type Point = Readonly<{ x: number; y: number }>;
export type TileHeights = readonly number[];

export const GRID = { columns: 16, rows: 12, tileWidth: 48, tileHeight: 24 } as const;

const HALF_WIDTH = GRID.tileWidth / 2;
const HALF_HEIGHT = GRID.tileHeight / 2;
const MAP_SPACE: Point = { x: 0, y: 0 };

export const DISTRICT_BANDS: Readonly<Record<DistrictId, Readonly<{ first: number; last: number }>>> = {
	harbor: { first: 0, last: 5 },
	market: { first: 6, last: 10 },
	ridge: { first: 11, last: 15 },
};

export function districtOf(column: number): DistrictId {
	const district = DISTRICT_IDS.find((id) => column >= DISTRICT_BANDS[id].first && column <= DISTRICT_BANDS[id].last);
	if (!district) throw new RangeError(`column ${column} is outside the ${GRID.columns}-column map`);
	return district;
}

export function toScreen(column: number, row: number, origin: Point = MAP_SPACE): Point {
	return {
		x: origin.x + ((column - row) * GRID.tileWidth) / 2,
		y: origin.y + ((column + row) * GRID.tileHeight) / 2,
	};
}

export function tileCenter(tile: Tile, origin: Point = MAP_SPACE): Point {
	const top = toScreen(tile.column, tile.row, origin);
	return { x: top.x, y: top.y + HALF_HEIGHT };
}

// Undoing the projection maps each tile's diamond onto the unit square [column, column + 1) x [row, row + 1),
// so flooring the inverse is the diamond hit test: a point past any diamond edge lands in that edge's neighbor.
export function toTile(x: number, y: number, origin: Point = MAP_SPACE): Tile | null {
	const across = (x - origin.x) / HALF_WIDTH;
	const down = (y - origin.y) / HALF_HEIGHT;
	const column = Math.floor((down + across) / 2);
	const row = Math.floor((down - across) / 2);
	const onGrid = column >= 0 && column < GRID.columns && row >= 0 && row < GRID.rows;
	return onGrid ? { column, row } : null;
}

export const TILES: readonly Tile[] = Array.from({ length: GRID.columns * GRID.rows }, (_, index) => ({
	column: index % GRID.columns,
	row: Math.floor(index / GRID.columns),
})).sort((a, b) => a.row + a.column - (b.row + b.column));

export function tileToScreen(tile: Tile, height: number, camera: Camera): Point {
	const ground = toScreen(tile.column, tile.row);
	return {
		x: camera.offsetX + ground.x * camera.zoom,
		y: camera.offsetY + (ground.y - height) * camera.zoom,
	};
}

export function screenToTile(point: Point, camera: Camera, heights: TileHeights): Tile | null {
	const x = (point.x - camera.offsetX) / camera.zoom;
	const y = (point.y - camera.offsetY) / camera.zoom;
	for (let index = TILES.length - 1; index >= 0; index--) {
		const tile = TILES[index];
		if (!tile) continue;
		const corner = toScreen(tile.column, tile.row);
		const height = heights[tile.row * GRID.columns + tile.column] ?? 0;
		const dx = Math.abs(x - corner.x) / HALF_WIDTH;
		const dy = Math.abs(y - (corner.y + HALF_HEIGHT - height)) / HALF_HEIGHT;
		if (dx + dy < 1) return tile;
	}
	return null;
}
