import type { DistrictId } from "../game/types";
import type { Point } from "./isometric";
import type { BuildingSite, Prop } from "./geography";

export type Sprite = (ctx: CanvasRenderingContext2D, at: Point) => void;
export type PumpState = "damaged" | "working" | "repaired";

export const PALETTE = {
	ground: {
		harbor: ["#dcc596", "#d3bb8a"],
		market: ["#cfa070", "#c79868"],
		ridge: ["#abb381", "#a2aa78"],
	} satisfies Record<DistrictId, readonly [string, string]>,
	gridLine: "rgba(64, 44, 28, 0.25)",
	bandEdge: "rgba(64, 44, 28, 0.7)",
	slabFront: "#8a6a4a",
	slabSide: "#6f5239",
	sea: "#4c84a3",
	wave: "#8dbbd2",
	foam: "#eef5f2",
	road: "#8d7c68",
	roadEdge: "#6c5d4c",
	labelFill: "rgba(43, 35, 28, 0.78)",
	labelSelected: "#14222a",
	labelText: "#f3ebdd",
	outline: "#fffdf6",
	outlineShadow: "#14222a",
	selectedTint: "rgba(255, 252, 240, 0.16)",
	hoverFill: "rgba(255, 252, 240, 0.5)",
	hoverEdge: "#fffdf6",
} as const;

const INK = "#2b231c";

export function polygon(ctx: CanvasRenderingContext2D, points: readonly Point[], fill: string, stroke?: string) {
	ctx.beginPath();
	for (const [index, { x, y }] of points.entries()) {
		if (index === 0) ctx.moveTo(x, y);
		else ctx.lineTo(x, y);
	}
	ctx.closePath();
	ctx.fillStyle = fill;
	ctx.fill();
	if (stroke) {
		ctx.strokeStyle = stroke;
		ctx.lineWidth = 1;
		ctx.stroke();
	}
}

type BoxColors = Readonly<{ left: string; right: string; roof?: string }>;

function box(ctx: CanvasRenderingContext2D, at: Point, halfWidth: number, wallHeight: number, colors: BoxColors) {
	const halfDepth = halfWidth / 2;
	const left = { x: at.x - halfWidth, y: at.y };
	const front = { x: at.x, y: at.y + halfDepth };
	const right = { x: at.x + halfWidth, y: at.y };
	const back = { x: at.x, y: at.y - halfDepth };
	const lift = (p: Point) => ({ x: p.x, y: p.y - wallHeight });
	polygon(ctx, [left, front, lift(front), lift(left)], colors.left, INK);
	polygon(ctx, [front, right, lift(right), lift(front)], colors.right, INK);
	if (colors.roof) polygon(ctx, [lift(left), lift(back), lift(right), lift(front)], colors.roof, INK);
	return { left: lift(left), front: lift(front), right: lift(right) };
}

function house(ctx: CanvasRenderingContext2D, at: Point) {
	const eaves = box(ctx, at, 10, 9, { left: "#d9c7a4", right: "#eadbbd" });
	const apex = { x: at.x, y: eaves.front.y - 13 };
	polygon(ctx, [eaves.left, eaves.front, apex], "#a4553a", INK);
	polygon(ctx, [eaves.front, eaves.right, apex], "#c46a48", INK);
	polygon(
		ctx,
		[
			{ x: at.x + 4, y: at.y + 3 },
			{ x: at.x + 7, y: at.y + 1.5 },
			{ x: at.x + 7, y: at.y - 4.5 },
			{ x: at.x + 4, y: at.y - 3 },
		],
		"#5b4636",
	);
}

function clinic(ctx: CanvasRenderingContext2D, at: Point) {
	const roof = box(ctx, at, 13, 12, { left: "#dcd8cf", right: "#f4f1ea", roof: "#bfb8aa" });
	const sign = { x: at.x, y: roof.front.y - 14 };
	ctx.fillStyle = INK;
	ctx.fillRect(sign.x - 1, sign.y + 6, 2, 8);
	ctx.fillStyle = "#ffffff";
	ctx.fillRect(sign.x - 7, sign.y - 7, 14, 14);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1;
	ctx.strokeRect(sign.x - 6.5, sign.y - 6.5, 13, 13);
	ctx.fillStyle = "#1f6f78";
	ctx.fillRect(sign.x - 1.5, sign.y - 5, 3, 10);
	ctx.fillRect(sign.x - 5, sign.y - 1.5, 10, 3);
}

function sanitation(ctx: CanvasRenderingContext2D, at: Point) {
	const roof = box(ctx, at, 8, 11, { left: "#8b9590", right: "#a9b2ac", roof: "#6c7672" });
	ctx.fillStyle = "#4a5653";
	ctx.fillRect(roof.right.x - 5, roof.right.y - 9, 3, 9);
	polygon(
		ctx,
		[
			{ x: at.x + 2, y: at.y + 3 },
			{ x: at.x + 5, y: at.y + 1.5 },
			{ x: at.x + 5, y: at.y - 5.5 },
			{ x: at.x + 2, y: at.y - 4 },
		],
		"#3c4644",
	);
	ctx.strokeStyle = "#2f80c9";
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(at.x - 4, at.y + 2);
	ctx.lineTo(at.x - 13, at.y + 6.5);
	ctx.stroke();
}

function diamond(ctx: CanvasRenderingContext2D, at: Point, halfWidth: number, fill: string, stroke?: string) {
	polygon(
		ctx,
		[
			{ x: at.x - halfWidth, y: at.y },
			{ x: at.x, y: at.y + halfWidth / 2 },
			{ x: at.x + halfWidth, y: at.y },
			{ x: at.x, y: at.y - halfWidth / 2 },
		],
		fill,
		stroke,
	);
}

function waterDrop(ctx: CanvasRenderingContext2D, tip: Point, radius: number) {
	ctx.beginPath();
	ctx.moveTo(tip.x, tip.y);
	ctx.quadraticCurveTo(tip.x + radius * 1.2, tip.y + radius * 1.4, tip.x + radius, tip.y + radius * 2);
	ctx.arc(tip.x, tip.y + radius * 2, radius, 0, Math.PI);
	ctx.quadraticCurveTo(tip.x - radius * 1.2, tip.y + radius * 1.4, tip.x, tip.y);
	ctx.closePath();
	ctx.fillStyle = "#2f80c9";
	ctx.fill();
	ctx.strokeStyle = "#eaf4fb";
	ctx.lineWidth = 1.5;
	ctx.stroke();
}

function pumpStand(ctx: CanvasRenderingContext2D, at: Point, plinth: string, plinthHalfWidth: number) {
	diamond(ctx, at, plinthHalfWidth, plinth, INK);
	ctx.fillStyle = "#34495a";
	ctx.fillRect(at.x - 2, at.y - 15, 4, 15);
	ctx.fillRect(at.x + 2, at.y - 12, 5, 2);
	ctx.strokeStyle = "#34495a";
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(at.x - 1, at.y - 14);
	ctx.lineTo(at.x - 7, at.y - 19);
	ctx.stroke();
}

function damagedPump(ctx: CanvasRenderingContext2D, at: Point) {
	diamond(ctx, { x: at.x + 3, y: at.y + 2 }, 13, "#7b6a55");
	diamond(ctx, at, 8, "#8d8f8b", INK);
	polygon(
		ctx,
		[
			{ x: at.x - 2, y: at.y },
			{ x: at.x + 2, y: at.y },
			{ x: at.x + 8, y: at.y - 13 },
			{ x: at.x + 4, y: at.y - 14 },
		],
		"#4f4b45",
		INK,
	);
	ctx.strokeStyle = "#4f4b45";
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(at.x - 4, at.y + 3);
	ctx.lineTo(at.x - 12, at.y);
	ctx.stroke();
	ctx.strokeStyle = "#edc25e";
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(at.x - 16, at.y - 9);
	ctx.lineTo(at.x + 14, at.y - 2);
	ctx.moveTo(at.x - 14, at.y - 2);
	ctx.lineTo(at.x + 15, at.y - 9);
	ctx.stroke();
}

function workingPump(ctx: CanvasRenderingContext2D, at: Point) {
	pumpStand(ctx, at, "#9aa3a6", 8);
	waterDrop(ctx, { x: at.x, y: at.y - 33 }, 5);
}

function repairedPump(ctx: CanvasRenderingContext2D, at: Point) {
	ctx.strokeStyle = "#2f80c9";
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(at.x, at.y);
	ctx.lineTo(at.x + 16, at.y + 8);
	ctx.stroke();
	pumpStand(ctx, at, "#e6edef", 12);
	waterDrop(ctx, { x: at.x, y: at.y - 40 }, 7);
	ctx.fillStyle = "#ffffff";
	ctx.fillRect(at.x - 3, at.y - 29, 2, 3);
}

export const SPRITES = { house, clinic, sanitation } as const satisfies Record<string, Sprite>;

export const PUMPS: Readonly<Record<PumpState, Sprite>> = {
	damaged: damagedPump,
	working: workingPump,
	repaired: repairedPump,
};

const BUILDING_COLORS = {
	house: { left: "#cfb891", right: "#e6d5b5", roof: "#aa5b44" },
	shop: { left: "#bd9d76", right: "#e1c399", roof: "#7c755a" },
	civic: { left: "#b4b8aa", right: "#e1e4d5", roof: "#547b80" },
	warehouse: { left: "#9d9f92", right: "#c4c7b8", roof: "#686d68" },
} as const;

export function drawBuilding(ctx: CanvasRenderingContext2D, at: Point, site: BuildingSite, zoom: number, floodDamage: boolean) {
	const halfWidth = site.use === "shop" ? 17 : site.use === "warehouse" ? 16 : 13;
	const height = site.storeys * 8 + 6;
	const roof = box(ctx, at, halfWidth, height, BUILDING_COLORS[site.use]);
	ctx.fillStyle = site.seed % 2 === 0 ? "#f4e3bc" : "#d4e5d7";
	for (let floor = 0; floor < site.storeys; floor++) {
		const y = at.y - 8 - floor * 8;
		ctx.fillRect(at.x - halfWidth + 4, y, 3, 4);
		ctx.fillRect(at.x + halfWidth - 7, y, 3, 4);
	}
	ctx.fillStyle = "#564335";
	ctx.fillRect(at.x + 2, at.y - 8, 5, 8);
	if (floodDamage) {
		ctx.strokeStyle = "#806f5e";
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(at.x - halfWidth + 1, at.y - 4);
		ctx.lineTo(at.x + halfWidth - 1, at.y - 4);
		ctx.stroke();
	}
	if (site.use === "house") {
		const apex = { x: at.x, y: roof.front.y - 7 };
		polygon(ctx, [roof.left, roof.front, apex], "#a45443", INK);
		polygon(ctx, [roof.front, roof.right, apex], "#c46b4e", INK);
	}
	if (site.use === "shop") {
		const awningY = at.y - 12;
		polygon(ctx, [
			{ x: at.x - 15, y: awningY }, { x: at.x + 15, y: awningY },
			{ x: at.x + 18, y: awningY + 5 }, { x: at.x - 18, y: awningY + 5 },
		], "#e6d4a8");
		ctx.fillStyle = "#b65243";
		for (let x = -14; x <= 12; x += 9) ctx.fillRect(at.x + x, awningY + 1, 4, 4);
	}
	if (zoom >= 1.2 && site.use !== "house") {
		ctx.fillStyle = "#354c50";
		ctx.fillRect(at.x - 16, at.y - height + 3, 32, 12 / zoom + 3);
		ctx.fillStyle = "#ffffff";
		ctx.font = `700 ${12 / zoom}px system-ui, sans-serif`;
		ctx.textAlign = "center";
		ctx.textBaseline = "top";
		ctx.fillText(site.use === "shop" ? "OPEN" : site.use === "civic" ? "CARE" : "STORE", at.x, at.y - height + 4);
	}
}

export function drawProp(ctx: CanvasRenderingContext2D, at: Point, kind: Prop["kind"]) {
	const { x, y } = at;
	ctx.fillStyle = kind === "boat" ? "#e1e8dd" : kind === "sandbags" ? "#bd9f70" : "#614c3d";
	if (kind === "pole") {
		ctx.fillRect(x - 1, y - 21, 2, 21);
		ctx.fillStyle = "#e8c686";
		ctx.fillRect(x - 3, y - 22, 6, 4);
	} else if (kind === "bench") {
		ctx.fillRect(x - 8, y - 5, 16, 2);
		ctx.fillRect(x - 7, y - 3, 2, 5);
		ctx.fillRect(x + 5, y - 3, 2, 5);
	} else if (kind === "bin") {
		ctx.fillRect(x - 3, y - 8, 6, 8);
		ctx.fillRect(x - 4, y - 9, 8, 2);
	} else if (kind === "fence") {
		ctx.fillRect(x - 10, y - 5, 20, 2);
		ctx.fillRect(x - 8, y - 7, 2, 7);
		ctx.fillRect(x + 6, y - 7, 2, 7);
	} else if (kind === "boat") {
		polygon(ctx, [
			{ x: x - 11, y }, { x, y: y + 5 }, { x: x + 11, y }, { x, y: y - 4 },
		], ctx.fillStyle);
		ctx.fillStyle = "#604638";
		ctx.fillRect(x, y - 12, 1, 12);
	} else {
		for (let i = -1; i <= 1; i++) {
			polygon(ctx, [
				{ x: x + i * 7 - 4, y }, { x: x + i * 7, y: y + 3 },
				{ x: x + i * 7 + 4, y }, { x: x + i * 7, y: y - 3 },
			], ctx.fillStyle);
		}
	}
}
