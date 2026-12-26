import { test, expect } from "@playwright/test";
import {
    continueFromImagePage,
    isPrintifyAuthorised,
    PRINTIFY_SKIP_REASON,
} from "../helpers/imageFlow";

test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Make my design" }).click();
});

test.describe("Additional Options", () => {
    test.beforeEach(async ({ page }) => {
        test.skip(!(await isPrintifyAuthorised()), PRINTIFY_SKIP_REASON);
        await page.getByPlaceholder("Example: An astronaut playing").click();
        await page
            .getByPlaceholder("Example: An astronaut playing")
            .fill("bird");
    });
    test("User can select None for location and style and this should mean that the prompt is not concatenated", async ({
        page,
    }) => {
        await page.getByTestId("Generate Image Button").click();
        await page.locator("button").filter({ hasText: "Style: None" }).click();
        await page.getByLabel("Style: None").click();
        await page
            .locator("button")
            .filter({ hasText: "Location: None" })
            .click();
        await page.getByLabel("Location: None").click();
        await page.getByTestId("Continue Button").click();
        await continueFromImagePage(page);
        await page.waitForURL(/product/);
        await expect(
            page.getByRole("button", { name: "Buy now" }),
        ).toBeVisible();
    });

    test("User can select pixel art for style and generate an image", async ({
        page,
    }) => {
        await page.getByTestId("Generate Image Button").click();
        await page.locator("button").filter({ hasText: "Style: None" }).click();
        await page.getByLabel("Style: Pixel Art").click();
        await page
            .locator("button")
            .filter({ hasText: "Location: None" })
            .click();
        await page.getByLabel("Location: None").click();
        await page.getByTestId("Continue Button").click();
        await continueFromImagePage(page);
        await page.waitForURL(/product/);
        await expect(
            page.getByRole("button", { name: "Buy now" }),
        ).toBeVisible();
    });
});

test("User can randomise their prompt", async ({ page }) => {
    await expect(
        page.getByPlaceholder("Example: An astronaut playing"),
    ).toHaveText("test prompt");
    await page.getByText("Randomise").click();
    await expect(
        page.getByPlaceholder("Example: An astronaut playing"),
    ).not.toBeEmpty();
    await expect(
        page.getByPlaceholder("Example: An astronaut playing"),
    ).not.toHaveText("test prompt");
});

test("User is blocked if their prompt contains anything explicit", async ({
    page,
}) => {
    await page.goto("/create");
    await page.getByPlaceholder("Example: An astronaut playing").click();
    await page
        .getByPlaceholder("Example: An astronaut playing")
        .fill("a naked person");
    await page.getByTestId("Generate Image Button").click();
    await page.getByTestId("Continue Button").click();
    await expect(
        page.getByRole("heading", { name: "We can't generate this prompt" }),
    ).toBeVisible();
    await expect(page.getByText("Blocked:")).toBeVisible();
    await expect(
        page.getByRole("alertdialog").getByRole("button", { name: "Continue" }),
    ).toHaveCount(0);
});

test("User is blocked if their prompt contains anything copyrighted", async ({
    page,
}) => {
    await page.goto("/create");
    await page.getByPlaceholder("Example: An astronaut playing").click();
    await page
        .getByPlaceholder("Example: An astronaut playing")
        .fill("mario from nintendo");
    await page.getByTestId("Generate Image Button").click();
    await page.getByTestId("Continue Button").click();
    await expect(
        page.getByRole("heading", { name: "We can't generate this prompt" }),
    ).toBeVisible();
    await expect(page.getByText("Blocked:")).toBeVisible();
    await expect(
        page.getByRole("alertdialog").getByRole("button", { name: "Continue" }),
    ).toHaveCount(0);
});
