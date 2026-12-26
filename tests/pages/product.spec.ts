import { devices, expect, Page, test } from "@playwright/test";
import {
    createTestImage,
    isPrintifyAuthorised,
    mockCountry,
    PRINTIFY_SKIP_REASON,
} from "../helpers/imageFlow";
import { shot } from "../helpers/screenshot";

const { viewport, userAgent, hasTouch } = devices["Pixel 7"];
test.use({ viewport, userAgent, hasTouch, deviceScaleFactor: 1 });

test.beforeEach(async ({ page }) => {
    test.skip(!(await isPrintifyAuthorised()), PRINTIFY_SKIP_REASON);
    await mockCountry(page, "GB");
});

const firstPhoto = (page: Page) => page.getByAltText("Product Image").first();

/** Share of the back photo that is the red of the test design. */
const redOnTheBack = (page: Page) =>
    page.evaluate(() => {
        const photo = Array.from(
            document.querySelectorAll<HTMLImageElement>(
                'img[alt="Product Image"]',
            ),
        ).find((img) => /camera_label=back/.test(img.src));
        if (!photo?.complete || !photo.naturalWidth) return -1;
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 200;
        const context = canvas.getContext("2d")!;
        context.drawImage(photo, 0, 0, 200, 200);
        const { data } = context.getImageData(0, 0, 200, 200);
        let red = 0;
        for (let i = 0; i < data.length; i += 4) {
            if (data[i] > 150 && data[i + 1] < 90 && data[i + 2] < 90) red++;
        }
        return red / (200 * 200);
    });

test("a white product still blends into the background", async ({
    page,
    request,
}) => {
    const imageId = await createTestImage(request);
    await page.goto(
        `/product/T%20Shirt?country=GB&imageId=${imageId}&size=L&color=Black`,
    );
    await expect(firstPhoto(page)).toBeVisible({ timeout: 45_000 });

    await page.getByRole("button", { name: "Colour: Black" }).click();
    await shot(page, "5-0-colours");
    await page.getByRole("button", { name: "White", exact: true }).click();
    await page.getByRole("button", { name: "Done" }).click();
    await expect(
        page.getByRole("button", { name: "Colour: White" }),
    ).toBeVisible();
    await expect(firstPhoto(page)).toHaveAttribute(
        "data-background",
        "blended",
        { timeout: 45_000 },
    );
    await expect(page).toHaveURL(/color=White/);
    await shot(page, "5-1-white");
});

test("the design can move to the back and be resized", async ({
    page,
    request,
}) => {
    test.setTimeout(150_000);
    const imageId = await createTestImage(request);
    await page.goto(
        `/product/Hoodie?country=GB&imageId=${imageId}&size=L&color=Navy`,
    );
    await expect(firstPhoto(page)).toBeVisible({ timeout: 45_000 });

    const updating = page.getByText("Updating mockups...");
    await page.getByRole("button", { name: "Design: Front" }).click();
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expect(updating).toBeVisible();
    await expect(page.getByRole("button", { name: "Buy now" })).toBeDisabled();
    await expect(updating).toBeHidden({ timeout: 45_000 });
    await expect(page).toHaveURL(/position=back/);
    // The photo itself must show the design, not a saved copy of a blank back.
    await expect
        .poll(() => redOnTheBack(page), { timeout: 30_000 })
        .toBeGreaterThan(0.003);
    const redBefore = await redOnTheBack(page);
    await shot(page, "5-2-back");

    await page.getByRole("slider", { name: "Size" }).press("ArrowLeft");
    await expect(updating).toBeVisible();
    await expect(updating).toBeHidden({ timeout: 45_000 });
    await expect(page).toHaveURL(/position=back&scale=/);
    await expect
        .poll(() => redOnTheBack(page), { timeout: 30_000 })
        .toBeGreaterThan(0);
    await expect
        .poll(() => redOnTheBack(page), { timeout: 30_000 })
        .toBeLessThan(redBefore);
    await shot(page, "5-3-adjust");

    // Leave the shared product as other tests expect to find it.
    await page.getByRole("button", { name: "Front", exact: true }).click();
    await expect(updating).toBeHidden({ timeout: 45_000 });
});

test("switches product and size", async ({ page, request }) => {
    const imageId = await createTestImage(request);
    await page.goto(`/product/Hoodie?country=GB&imageId=${imageId}`);
    await page.getByRole("button", { name: "Change product: Hoodie" }).click();
    await page.getByRole("button", { name: "Phone case" }).click();
    await page.waitForURL(/Phone%20Case/);
    await page.getByRole("button", { name: "Size: iPhone 15" }).click();
    await shot(page, "5-4-sizes");
    await page
        .getByRole("button", { name: "iPhone 15 Pro", exact: true })
        .click();
    await expect(
        page.getByRole("button", { name: "Size: iPhone 15 Pro" }),
    ).toBeVisible();
    await expect(page).toHaveURL(/size=iPhone\+15\+Pro/);
});

test("Buy now and the price stay on screen", async ({ page, request }) => {
    const imageId = await createTestImage(request);
    await page.goto(`/product/Poster?country=GB&imageId=${imageId}`);
    const price = page.getByText(/^£\d+$/);
    const buy = page.getByRole("button", { name: "Buy now" });
    await expect(price).toBeInViewport();
    await expect(buy).toBeInViewport();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(price).toBeInViewport();
    await expect(buy).toBeInViewport();
});
