import { describe, expect, it } from "vitest";
import { buildGeography } from "../graphics/geography";
import { GRID } from "../graphics/isometric";

describe("town geography", () => {
	it("builds the same town from the same seed on every call", () => {
		expect(buildGeography()).toEqual(buildGeography());
	});

	it("covers all 192 tiles and keeps the original landmark sites", () => {
		const town = buildGeography();
		expect(town.parcels).toHaveLength(GRID.columns * GRID.rows);
		expect(new Set(town.parcels.map(({ tile }) => `${tile.column},${tile.row}`)).size).toBe(192);
		expect(town.landmarks.filter(({ kind }) => kind === "pump").map(({ tile }) => tile)).toEqual([
			{ column: 2, row: 8 }, { column: 8, row: 8 }, { column: 13, row: 7 },
		]);
	});

	it("puts Harbor below Market and raises Ridge above the floodplain", () => {
		const { heights, floodplain, seafront } = buildGeography();
		expect(heights[8 * GRID.columns + 2]).toBeLessThan(heights[8 * GRID.columns + 8]!);
		expect(heights[8 * GRID.columns + 13]).toBeGreaterThan(heights[8 * GRID.columns + 8]!);
		expect(floodplain.every(({ column }) => column < 5)).toBe(true);
		expect(seafront).toHaveLength(GRID.rows);
	});
});
