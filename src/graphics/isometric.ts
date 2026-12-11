import { DISTRICT_IDS } from "../game/config";
import type { DistrictId } from "../game/types";

export type Tile = Readonly<{ column: number; row: number }>;
export type Point = Readonly<{ x: number; y: number }>;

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

export function mapOrigin(width: number, height: number): Point {
	const left = -GRID.rows * HALF_WIDTH;
	const right = GRID.columns * HALF_WIDTH;
	const mapHeight = (GRID.columns + GRID.rows) * HALF_HEIGHT;
	return {
		x: Math.round(width / 2 - (left + right) / 2),
		y: Math.round((height - mapHeight) / 2),
	};
}
