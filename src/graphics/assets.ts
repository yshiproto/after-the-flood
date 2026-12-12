import type { DistrictId } from "../game/types";
import type { Point } from "./isometric";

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
