import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.PW_PORT ?? "5179";
const externalBaseURL = process.env.PLAYWRIGHT_BASE_URL;

// Under parallel load, Firefox ran reload and route tests in up to 35.8 s, 11 of 240 loaded persistence runs reached 30 s,
// and Chromium timed out twice in browser.newContext before any test body ran, all against the 30 s default.
// A per-test test.setTimeout cannot cover beforeEach or the fixture launch, so this limit is global. The describe-level
// and per-test allowances in tests/e2e/ stay because they record which tests were measured slow.
const TEST_TIMEOUT_MS = 60_000;

export default defineConfig({
	testDir: "tests/e2e",
	timeout: TEST_TIMEOUT_MS,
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
