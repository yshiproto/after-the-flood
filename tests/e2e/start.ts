import { expect, type Page } from "@playwright/test";

export async function skipTutorial(page: Page) {
	const tutorial = page.getByRole("dialog", { name: "Choose a district" });
	await tutorial.getByRole("button", { name: "Skip" }).click();
	await expect(tutorial).toBeHidden();
}

export async function startCampaign(page: Page, path = "/") {
	await page.goto(path);
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await skipTutorial(page);
	await expect(page.getByRole("heading", { name: /^Actions for / })).toBeVisible();
}

export async function continueCampaign(page: Page) {
	const resume = page.getByRole("button", { name: "Continue campaign" });
	await expect(resume).toBeFocused();
	await resume.click();
	await expect(resume).toBeHidden();
}
