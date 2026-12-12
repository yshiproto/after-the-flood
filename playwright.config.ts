import { defineConfig, devices } from "@playwright/test";

const PORT = 5179;

export default defineConfig({
	testDir: "tests/e2e",
	fullyParallel: true,
	reporter: "list",
	use: {
		baseURL: `http://localhost:${PORT}`,
		trace: "retain-on-failure",
	},
	projects: [
		{ name: "chromium", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
		{ name: "firefox", use: { ...devices["Desktop Firefox"] } },
		{ name: "webkit", use: { ...devices["Desktop Safari"] } },
	],
	webServer: {
		command: `npm run dev -- --port ${PORT} --strictPort --bypass-lock`,
		url: `http://localhost:${PORT}`,
		reuseExistingServer: false,
	},
});
