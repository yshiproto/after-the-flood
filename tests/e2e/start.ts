import { expect, type Page } from "@playwright/test";

export async function startCampaign(page: Page) {
	await page.goto("/");
	await page.getByRole("button", { name: "Play", exact: true }).click();
	const tutorial = page.getByRole("dialog", { name: "Choose a district" });
	await tutorial.getByRole("button", { name: "Skip" }).click();
	await expect(tutorial).toBeHidden();
	await expect(page.getByRole("heading", { name: /^Actions for / })).toBeVisible();
}
