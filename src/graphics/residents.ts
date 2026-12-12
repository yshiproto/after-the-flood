import type { District, DistrictId } from "../game/types";

export type Pose = "standing" | "carrying" | "walking";
export type Resident = Readonly<{
	id: number;
	district: DistrictId;
	at: Readonly<{ x: number; y: number }>;
	pose: Pose;
	shirt: number;
	phase: number;
}>;

const PUMP_STREETS: Readonly<Record<DistrictId, Readonly<{ x: number; y: number }>>> = {
	harbor: { x: 2, y: 8 },
	market: { x: 8, y: 8 },
	ridge: { x: 13, y: 7 },
};

export function residentsOf(district: District): readonly Resident[] {
	const queueLength = 2 + Math.round((100 - district.permanentWater) / 12);
	const pump = PUMP_STREETS[district.id];
	const queue = Array.from({ length: queueLength }, (_, id): Resident => ({
		id,
		district: district.id,
		at: { x: pump.x - 0.85 + (id % 5) * 0.37, y: pump.y + 0.72 + Math.floor(id / 5) * 0.34 },
		pose: id % 3 === 0 ? "carrying" : "standing",
		shirt: (id * 7 + district.id.length) % 5,
		phase: (id * 0.17) % 1,
	}));
	const walkers: Resident[] = [0, 1].map((index): Resident => ({
		id: queueLength + index,
		district: district.id,
		at: { x: pump.x - 1 + index * 1.7, y: 6.5 },
		pose: "walking",
		shirt: (queueLength + index * 3) % 5,
		phase: index * 0.5,
	}));
	return [...queue, ...walkers];
}
