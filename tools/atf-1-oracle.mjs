const start = () => ({
	harbor: { pop: 180, water: 20, sanitation: 25, baseCare: 0, newCare: 0, exposure: 1.25, tempWater: 0, tempOrs: 0, bonus: false },
	market: { pop: 240, water: 55, sanitation: 45, baseCare: 2, newCare: 0, exposure: 1.05, tempWater: 0, tempOrs: 0, bonus: false },
	ridge: { pop: 180, water: 85, sanitation: 75, baseCare: 3, newCare: 0, exposure: 0.9, tempWater: 0, tempOrs: 0, bonus: false },
});
const clamp = (v) => Math.max(0, Math.min(100, v));

function resolve(ds) {
	const out = {};
	for (const [id, d] of Object.entries(ds)) {
		const effective = clamp(d.water + d.tempWater);
		const raw = d.pop * 0.045 * (1 - (0.7 * effective) / 100) * (1 - (0.25 * d.sanitation) / 100) * d.exposure;
		const newCases = Math.round(raw);
		const care = d.baseCare + d.newCare + d.tempOrs;
		out[id] = { raw, newCases, untreated: Math.max(0, newCases - Math.min(newCases, care)) };
	}
	const all = Object.values(ds);
	const townWater = Math.round(all.reduce((a, d) => a + d.pop * d.water, 0) / all.reduce((a, d) => a + d.pop, 0));
	const waters = all.map((d) => d.water);
	return {
		out,
		townNew: Object.values(out).reduce((a, r) => a + r.newCases, 0),
		townUntreated: Object.values(out).reduce((a, r) => a + r.untreated, 0),
		townWater,
		townWaterRaw: all.reduce((a, d) => a + d.pop * d.water, 0) / all.reduce((a, d) => a + d.pop, 0),
		gap: Math.max(...waters) - Math.min(...waters),
	};
}

const actions = {
	water: { credits: 35, kits: 0, apply: (s, d) => { d.water = clamp(d.water + 30 + (d.bonus ? 5 : 0)); d.bonus = false; } },
	sanitation: { credits: 24, kits: 0, apply: (s, d) => { d.sanitation = clamp(d.sanitation + 25 + (d.bonus ? 5 : 0)); d.bonus = false; } },
	treatment: { credits: 28, kits: 0, apply: (s, d) => { d.newCare = 6; } },
	delivery: { credits: 12, kits: 3, apply: (s, d) => { d.tempWater = 25; } },
	ors: { credits: 7, kits: 4, apply: (s, d) => { d.tempOrs = 6; } },
	codesign: { credits: 8, kits: 0, apply: (s, d) => { s.collab = Math.min(100, s.collab + 10); d.bonus = true; } },
};

function play(name, plan) {
	const s = { ds: start(), credits: 90, kits: 10, collab: 45, cumulative: 0 };
	let minMargin = Infinity;
	let last; const weekly = [];
	for (let week = 1; week <= 8; week++) {
		for (const [kind, district] of plan[week] ?? []) {
			const a = actions[kind];
			s.credits -= a.credits;
			s.kits -= a.kits;
			if (s.credits < 0 || s.kits < 0) throw new Error(`${name}: negative resources in week ${week}`);
			a.apply(s, s.ds[district]);
		}
		last = resolve(s.ds);
		s.cumulative += last.townUntreated; weekly.push(`${last.townNew}/${last.townUntreated}`);
		for (const r of Object.values(last.out)) minMargin = Math.min(minMargin, Math.abs((r.raw % 1) - 0.5));
		for (const d of Object.values(s.ds)) { d.tempWater = 0; d.tempOrs = 0; }
		if (week < 8) { s.credits += 16; s.kits = Math.min(15, s.kits + 3); }
	}
	const targets = [last.townWater >= 75, last.gap <= 20, last.townNew <= 11, last.townUntreated <= 3, s.collab >= 55];
	const met = targets.filter(Boolean).length;
	const tier = met === 5 ? "Equitable Recovery" : met >= 3 ? "Partial Stabilization" : "Unfinished Recovery";
	console.log(`${name}: harbor=${JSON.stringify(s.ds.harbor)} kits=${s.kits} cumulative=${s.cumulative} weekly=${JSON.stringify(weekly)} water=${last.townWater}% (raw ${last.townWaterRaw}) gap=${last.gap}pp new=${last.townNew} untreated=${last.townUntreated} collab=${s.collab} credits=${s.credits} met=${met} tier=${tier} minRoundingMargin=${minMargin.toFixed(4)}`);
}

play("reference", { 1: [["water", "harbor"], ["treatment", "harbor"]], 2: [["water", "harbor"], ["codesign", "market"]], 5: [["water", "market"]] });
play("no-codesign", { 1: [["water", "harbor"], ["treatment", "harbor"]], 2: [["water", "harbor"]], 5: [["water", "market"]] });
play("do-nothing", {});
play("ignore-harbor", { 1: [["water", "market"], ["codesign", "market"]], 2: [["sanitation", "market"]], 4: [["water", "ridge"], ["treatment", "market"]], 6: [["water", "market"]] });
play("delivery-only", Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((w) => [w, [["delivery", "harbor"]]])));
play("guards", { 1: [["delivery", "harbor"], ["ors", "harbor"]], 2: [["delivery", "market"], ["treatment", "harbor"]], 3: [["codesign", "harbor"], ["water", "harbor"]], 4: [["sanitation", "harbor"]] });
play("care-only", { 1: [["treatment", "harbor"], ["ors", "market"]] });
play("codesign-bonus", { 1: [["codesign", "harbor"], ["sanitation", "harbor"]], 2: [["sanitation", "harbor"]] });
play("undo", { 2: [["water", "harbor"]] });
