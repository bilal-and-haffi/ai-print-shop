import { examples } from "@/lib/examples";
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    await page.goto("/");
});

test("has title", async ({ page }) => {
    await expect(page).toHaveTitle(/AI Print Shop/);
});

test("shows email address", async ({ page }) => {
    await expect(
        page.getByRole("link", { name: "customer-service@ai-print-shop.com" }),
    ).toBeVisible();
});

test("links every example to its products", async ({ page }) => {
    const links = page.getByRole("link", {
        name: "Browse products with this",
    });
    await expect(links).toHaveCount(examples.length);
});

test("takes the prompt to the create page", async ({ page }) => {
    const prompt = "A fox & a guitar, 100% cheerful";
    await page.getByLabel("Your idea").fill(prompt);
    await page.getByRole("button", { name: "Make my design" }).click();
    await page.waitForURL(/\/create\?country=/);
    await expect(
        page.getByPlaceholder("Example: An astronaut playing"),
    ).toHaveValue(prompt);
});

test("header links to help", async ({ page }) => {
    await page.getByRole("banner").getByRole("link", { name: "Help" }).click();
    await page.waitForURL(/\/support/);
});
