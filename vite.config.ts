import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const PAGES_BASE = "/after-the-flood/";

export default defineConfig(({ command, isPreview }) => ({
	base: command === "build" || isPreview ? PAGES_BASE : "/",
	plugins: [react()],
	test: {
		include: ["src/tests/**/*.test.ts"],
	},
}));
