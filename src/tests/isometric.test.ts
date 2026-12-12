import { describe, expect, it } from "vitest";
import { DISTRICT_IDS } from "../game/config";
import { fitCamera, panBy, zoomAround } from "../graphics/camera";
import { DISTRICT_BANDS, GRID, TILES, districtOf, screenToTile, tileCenter, tileToScreen, toScreen, toTile } from "../graphics/isometric";

const ORIGIN = { x: 437, y: 61 };
const NUDGE = 0.02;

const edgeProbes = (column: number, row: number) => [
	{ edge: "upper right", outside: [column + 0.5, row - NUDGE], neighbor: { column, row: row - 1 } },
	{ edge: "lower right", outside: [column + 1 + NUDGE, row + 0.5], neighbor: { column: column + 1, row } },
	{ edge: "lower left", outside: [column + 0.5, row + 1 + NUDGE], neighbor: { column, row: row + 1 } },
	{ edge: "upper left", outside: [column - NUDGE, row + 0.5], neighbor: { column: column - 1, row } },
] as const;

const onGrid = ({ column, row }: { column: number; row: number }) =>
	column >= 0 && column < GRID.columns && row >= 0 && row < GRID.rows;

describe("isometric projection", () => {
	it("lists all 192 tiles once, ordered back to front by row + column", () => {
		expect(TILES).toHaveLength(192);
		expect(new Set(TILES.map(({ column, row }) => `${column},${row}`)).size).toBe(192);
		const depths = TILES.map(({ column, row }) => column + row);
		expect(depths).toEqual([...depths].sort((a, b) => a - b));
	});

	it("places tile corners with the PRD 8.3 formulas", () => {
		expect(toScreen(0, 0, ORIGIN)).toEqual(ORIGIN);
		expect(toScreen(2, 8, ORIGIN)).toEqual({ x: 437 - 6 * 24, y: 61 + 10 * 12 });
		expect(toScreen(15, 0, ORIGIN)).toEqual({ x: 437 + 15 * 24, y: 61 + 15 * 12 });
	});

	it("round-trips toTile(toScreen(c, r)) and the tile center for all 192 tiles", () => {
		for (const { column, row } of TILES) {
			const corner = toScreen(column, row, ORIGIN);
			expect(toTile(corner.x, corner.y, ORIGIN)).toEqual({ column, row });
			const center = tileCenter({ column, row }, ORIGIN);
			expect(toTile(center.x, center.y, ORIGIN)).toEqual({ column, row });
		}
	});

	it("maps a point just outside each diamond edge to that edge's neighbor, or to nothing past the grid", () => {
		for (const { column, row } of TILES) {
			for (const { edge, outside, neighbor } of edgeProbes(column, row)) {
				const point = toScreen(outside[0], outside[1], ORIGIN);
				expect(toTile(point.x, point.y, ORIGIN), `tile ${column},${row} ${edge}`).toEqual(
					onGrid(neighbor) ? neighbor : null,
				);
			}
		}
	});

	it("hit-tests the diamond in pixels, not the bounding box", () => {
		const center = tileCenter({ column: 0, row: 0 });
		expect(center).toEqual({ x: 0, y: 12 });
		expect(toTile(0, 0.5)).toEqual({ column: 0, row: 0 });
		expect(toTile(0, -0.5)).toBeNull();
		expect(toTile(23, 12)).toEqual({ column: 0, row: 0 });
		expect(toTile(25, 12)).toBeNull();
		expect(toTile(20, 3)).toBeNull();
		expect(toTile(20, 21)).toEqual({ column: 1, row: 0 });
		expect(toTile(-20, 21)).toEqual({ column: 0, row: 1 });
	});

	it("returns nothing for points outside the grid", () => {
		expect(toTile(-1000, -1000, ORIGIN)).toBeNull();
		const pastLastRow = toScreen(5, GRID.rows + 0.5, ORIGIN);
		expect(toTile(pastLastRow.x, pastLastRow.y, ORIGIN)).toBeNull();
		const pastLastColumn = toScreen(GRID.columns + 0.5, 5, ORIGIN);
		expect(toTile(pastLastColumn.x, pastLastColumn.y, ORIGIN)).toBeNull();
	});
});

describe("camera and tile heights", () => {
	const viewport = { width: 1280, height: 720 };
	const flat = Array(GRID.columns * GRID.rows).fill(0);

	it("round-trips all 192 tile centers at fitted zoom and at zoom 2 with an offset", () => {
		const fit = fitCamera(viewport);
		const zoomed = { ...fit, zoom: 2, offsetX: 400, offsetY: 135 };
		for (const camera of [fit, zoomed]) {
			for (const tile of TILES) {
				const top = tileToScreen(tile, 0, camera);
				const center = { x: top.x, y: top.y + GRID.tileHeight * camera.zoom / 2 };
				expect(screenToTile(center, camera, flat), `${tile.column},${tile.row} at zoom ${camera.zoom}`).toEqual(tile);
			}
		}
	});

	it("hit-tests tiles with nonzero heights in screen space", () => {
		const heights = [...flat];
		const camera = { ...fitCamera(viewport), zoom: 2, offsetX: 350, offsetY: 170 };
		for (const tile of TILES) heights[tile.row * GRID.columns + tile.column] = tile.column > 10 ? 6 : tile.column < 4 ? -4 : 0;
		for (const tile of TILES) {
			const top = tileToScreen(tile, heights[tile.row * GRID.columns + tile.column]!, camera);
			const center = { x: top.x, y: top.y + GRID.tileHeight * camera.zoom / 2 };
			expect(screenToTile(center, camera, heights), `${tile.column},${tile.row} at height ${heights[tile.row * GRID.columns + tile.column]}`).toEqual(tile);
		}
	});

	it("clamps zoom and pan without losing the viewport", () => {
		const fit = fitCamera(viewport);
		expect(zoomAround(fit, { x: 640, y: 360 }, 100).zoom).toBe(2.5);
		expect(zoomAround(fit, { x: 640, y: 360 }, 0.001).zoom).toBe(fit.zoom);
		expect(panBy(fit, 10_000, 10_000).offsetX).toBe(fit.offsetX);
	});
});

describe("districtOf", () => {
	it("covers every column exactly once: Harbor 0 to 5, Market 6 to 10, Ridge 11 to 15", () => {
		const columns = Array.from({ length: GRID.columns }, (_, column) => column);
		expect(columns.map(districtOf)).toEqual([
			...Array(6).fill("harbor"),
			...Array(5).fill("market"),
			...Array(5).fill("ridge"),
		]);
		for (const column of columns) {
			const owners = DISTRICT_IDS.filter((id) => column >= DISTRICT_BANDS[id].first && column <= DISTRICT_BANDS[id].last);
			expect(owners, `column ${column}`).toEqual([districtOf(column)]);
		}
	});

	it("rejects columns off the map", () => {
		expect(() => districtOf(-1)).toThrow(RangeError);
		expect(() => districtOf(GRID.columns)).toThrow(RangeError);
	});
});
