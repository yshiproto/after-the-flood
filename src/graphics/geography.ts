import { GRID, TILES, type Tile, type TileHeights } from "./isometric";

export type ParcelKind = "road-row" | "road-column" | "sidewalk" | "yard" | "cropland" | "beach" | "sea" | "block";
export type Parcel = Readonly<{ tile: Tile; kind: ParcelKind }>;
export type BuildingSite = Readonly<{
	tile: Tile;
	footprint: readonly Tile[];
	storeys: 1 | 2 | 3;
	use: "house" | "shop" | "civic" | "warehouse";
	seed: number;
}>;
export type Prop = Readonly<{ tile: Tile; kind: "pole" | "bench" | "bin" | "fence" | "boat" | "sandbags" }>;
export type LandmarkSite = Readonly<{ tile: Tile; kind: "pump" | "sanitation" | "clinic" }>;
export type Geography = Readonly<{
	parcels: readonly Parcel[];
	buildings: readonly BuildingSite[];
	props: readonly Prop[];
	landmarks: readonly LandmarkSite[];
	heights: TileHeights;
	seafront: readonly Tile[];
	floodplain: readonly Tile[];
}>;

const LANDMARKS: readonly LandmarkSite[] = [
	{ tile: { column: 2, row: 8 }, kind: "pump" },
	{ tile: { column: 8, row: 8 }, kind: "pump" },
	{ tile: { column: 13, row: 7 }, kind: "pump" },
	{ tile: { column: 3, row: 10 }, kind: "sanitation" },
	{ tile: { column: 7, row: 10 }, kind: "sanitation" },
	{ tile: { column: 14, row: 10 }, kind: "sanitation" },
	{ tile: { column: 2, row: 4 }, kind: "clinic" },
	{ tile: { column: 8, row: 4 }, kind: "clinic" },
	{ tile: { column: 13, row: 4 }, kind: "clinic" },
];


export function buildGeography(): Geography {
	let seed = 0x8f10a21;
	const next = () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 0x1_0000_0000;
	};
	const seafront = TILES.filter(({ column }) => column === 0);
	const floodplain = TILES.filter(({ column, row }) => column < 5 && row >= 7 && row !== 9);
	const heights = Array.from({ length: GRID.columns * GRID.rows }, (_, index) => {
		const column = index % GRID.columns;
		return column < 4 ? -5 + column : column >= 11 ? 6 + (column - 11) * 2 : 0;
	});
	const parcels: Parcel[] = [];
	const buildings: BuildingSite[] = [];
	const props: Prop[] = [];
	for (const tile of TILES) {
		const { column, row } = tile;
		const landmark = LANDMARKS.find((site) => site.tile.column === column && site.tile.row === row);
		const roadRow = row === 6;
		const roadColumn = column === 4 || column === 9 || column === 12;
		const kind: ParcelKind = column === 0 && row < 2 ? "sea"
			: column === 0 ? "beach"
			: roadRow ? "road-row"
			: roadColumn && !landmark ? "road-column"
			: landmark ? "sidewalk"
			: column >= 14 && (row < 5 || row > 8) ? "cropland"
			: row === 5 || row === 7 || column === 5 || column === 10 ? "sidewalk"
			: column < 3 && row > 6 ? "yard"
			: "block";
		parcels.push({ tile, kind });
		if (kind === "block" && next() > 0.27) {
			const roll = next();
			const use = column < 6 ? (roll > 0.85 ? "warehouse" : "house")
				: column < 11 ? (roll > 0.35 ? "shop" : "house")
				: roll > 0.7 ? "civic" : "house";
			const storeys = column >= 6 && roll > 0.72 ? 3 : roll > 0.35 ? 2 : 1;
			buildings.push({ tile, footprint: [tile], storeys, use, seed: Math.floor(next() * 0xffff) });
		} else if (kind === "sidewalk" && !landmark && next() > 0.8) {
			props.push({ tile, kind: column < 6 ? "fence" : column < 11 ? "bench" : "pole" });
		}
	}
	props.push({ tile: { column: 1, row: 10 }, kind: "boat" });
	props.push({ tile: { column: 2, row: 9 }, kind: "sandbags" });
	return { parcels, buildings: buildings.sort((a, b) => a.tile.column + a.tile.row - b.tile.column - b.tile.row), props, landmarks: LANDMARKS, heights, seafront, floodplain };
}

export const TOWN_GEOGRAPHY = buildGeography();
