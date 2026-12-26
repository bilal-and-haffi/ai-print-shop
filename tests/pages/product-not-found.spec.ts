import { test, expect } from "@playwright/test";

for (const [name, query] of [
    ["missing", "country=GB"],
    ["unknown", "country=GB&imageId=not-a-real-image"],
]) {
    test(`product page is friendly when imageId is ${name}`, async ({
        page,
    }) => {
        await page.goto(`/product/T%20Shirt?${query}`);
        await expect(page.getByText("We can't find that design")).toBeVisible();
        await expect(page.getByText("XXPromptXX")).toHaveCount(0);
        await page.getByRole("link", { name: "Create a new design" }).click();
        await expect(page.getByLabel("Your idea")).toBeVisible();
    });
}
