import { describe, expect, it } from "vitest";
import { createInitialState } from "../game/initialState";
import { residentsOf } from "../graphics/residents";

describe("town residents", () => {
	it("reduces the Harbor pump queue when permanent water rises", () => {
		const harbor = createInitialState().districts.harbor;
		const queue = residentsOf(harbor).filter(({ pose }) => pose !== "walking");
		const repaired = residentsOf({ ...harbor, permanentWater: 50 }).filter(({ pose }) => pose !== "walking");
		expect(queue).toHaveLength(2 + Math.round((100 - 20) / 12));
		expect(repaired).toHaveLength(2 + Math.round((100 - 50) / 12));
		expect(repaired.length).toBeLessThan(queue.length);
	});

	it("keeps walking residents and stable positions in every district", () => {
		for (const district of Object.values(createInitialState().districts)) {
			const residents = residentsOf(district);
			expect(residents).toEqual(residentsOf(district));
			expect(residents.filter(({ pose }) => pose === "walking")).toHaveLength(2);
			expect(residents.every(({ district: id }) => id === district.id)).toBe(true);
		}
	});
});
