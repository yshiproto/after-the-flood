import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.PW_PORT ?? "5179";
const externalBaseURL = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
	testDir: "tests/e2e",
	fullyParallel: true,
	reporter: "list",
	use: {
		baseURL: externalBaseURL ?? `http://localhost:${PORT}/`,
		trace: "retain-on-failure",
	},
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"], ...(process.env.GITHUB_ACTIONS ? {} : { channel: "chrome" }) },
		},
		{ name: "firefox", use: { ...devices["Desktop Firefox"] } },
		{ name: "webkit", use: { ...devices["Desktop Safari"] } },
	],
	webServer: externalBaseURL
		? undefined
		: {
				command: `npm run dev -- --port ${PORT} --strictPort --bypass-lock`,
				url: `http://localhost:${PORT}/`,
				reuseExistingServer: false,
			},
});
