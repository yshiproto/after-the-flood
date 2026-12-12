import { GRID, toScreen, type Point } from "./isometric";

export type Size = Readonly<{ width: number; height: number }>;
export type Camera = Readonly<{ zoom: number; offsetX: number; offsetY: number; width: number; height: number }>;

const SEA_WIDTH = 1.6;
const WORLD = {
	left: toScreen(-SEA_WIDTH, GRID.rows).x - 8,
	right: toScreen(GRID.columns, 0).x + 28,
	top: -50,
	bottom: toScreen(GRID.columns, GRID.rows).y + 40,
} as const;
export const MAX_ZOOM = 2.5;

export function minZoom(viewport: Size): number {
	return Math.min(MAX_ZOOM, viewport.width / (WORLD.right - WORLD.left), viewport.height / (WORLD.bottom - WORLD.top));
}

export function fitCamera(viewport: Size): Camera {
	return clampCamera({ zoom: minZoom(viewport), offsetX: 0, offsetY: 0, ...viewport }, viewport);
}

export function clampCamera(camera: Camera, viewport: Size): Camera {
	const zoom = Math.max(minZoom(viewport), Math.min(MAX_ZOOM, camera.zoom));
	const axis = (offset: number, start: number, end: number, length: number) => {
		const low = length - end * zoom;
		const high = -start * zoom;
		return low > high ? (low + high) / 2 : Math.max(low, Math.min(high, offset));
	};
	return {
		zoom,
		offsetX: axis(camera.offsetX, WORLD.left, WORLD.right, viewport.width),
		offsetY: axis(camera.offsetY, WORLD.top, WORLD.bottom, viewport.height),
		width: viewport.width,
		height: viewport.height,
	};
}

export function panBy(camera: Camera, dx: number, dy: number): Camera {
	return clampCamera({ ...camera, offsetX: camera.offsetX + dx, offsetY: camera.offsetY + dy }, camera);
}

export function zoomAround(camera: Camera, point: Point, factor: number): Camera {
	const zoom = Math.max(minZoom(camera), Math.min(MAX_ZOOM, camera.zoom * factor));
	const ratio = zoom / camera.zoom;
	return clampCamera({
		...camera,
		zoom,
		offsetX: point.x - (point.x - camera.offsetX) * ratio,
		offsetY: point.y - (point.y - camera.offsetY) * ratio,
	}, camera);
}
