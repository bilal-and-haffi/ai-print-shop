import { examples } from "@/lib/examples";
import { test, expect } from "@playwright/test";
import {
    isPrintifyAuthorised,
    PRINTIFY_SKIP_REASON,
    waitForDesign,
} from "../helpers/imageFlow";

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

test("an old create link opens home with the prompt and options", async ({
    page,
}) => {
    const stored = "Transparent background. In this style: Anime. a fox & cub";
    await page.goto(`/create?country=GB&prompt=${encodeURIComponent(stored)}`);
    await expect(page).toHaveURL(/\/\?country=GB/);
    await expect(page.getByLabel("Your idea")).toHaveValue("a fox & cub");
    for (const name of ["Transparent", "Anime"]) {
        await expect(page.getByRole("button", { name })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
    }
    await page.getByRole("button", { name: "Anime" }).click();
    await expect(page.getByRole("button", { name: "Anime" })).toHaveAttribute(
        "aria-pressed",
        "false",
    );
});

for (const [kind, prompt] of [
    ["explicit", "a naked person"],
    ["copyrighted", "mario from nintendo"],
]) {
    test(`blocks an ${kind} prompt and keeps it to edit`, async ({ page }) => {
        await page.getByLabel("Your idea").fill(prompt);
        await page.getByRole("button", { name: "Make my design" }).click();
        await expect(
            page.getByRole("heading", {
                name: "We can't generate this prompt",
            }),
        ).toBeVisible({ timeout: 30_000 });
        await page.getByRole("button", { name: "Edit prompt" }).click();
        await expect(page.getByLabel("Your idea")).toHaveValue(prompt);
        await expect(page).toHaveURL("/");
    });
}

test("goes straight from the prompt to the product", async ({ page }) => {
    test.skip(!(await isPrintifyAuthorised()), PRINTIFY_SKIP_REASON);
    await page.getByLabel("Your idea").fill("test prompt");
    await page.getByRole("button", { name: "Make my design" }).click();
    await waitForDesign(page);
    await expect(page.getByRole("button", { name: "Buy now" })).toBeVisible({
        timeout: 45_000,
    });

    // The back arrow returns to the prompt.
    await page.getByRole("link", { name: "Edit prompt" }).click();
    await expect(page.getByLabel("Your idea")).toHaveValue("test prompt");
});

test("header links to help", async ({ page }) => {
    await page.getByRole("banner").getByRole("link", { name: "Help" }).click();
    await page.waitForURL(/\/support/);
});
