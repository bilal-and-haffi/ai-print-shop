import {
    APIRequestContext,
    devices,
    expect,
    Page,
    test,
} from "@playwright/test";
import { buildProductHref } from "@/lib/printify/defaultProductOptions";
import { getEnabledProductsForCountry } from "@/lib/printify/productsData";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";
import {
    continueFromImagePage,
    isPrintifyAuthorised,
    mockCountry,
    PRINTIFY_SKIP_REASON,
} from "./helpers/imageFlow";
import { shot } from "./helpers/screenshot";
import {
    fillTestCard,
    submitPayment,
    waitForTestCheckout,
} from "./helpers/stripeCheckout";

// Customers mostly come from phones, so that is what the screenshots show.
// Pixel density stays at 1: Chromium draws Stripe's iframe too small above it.
const { viewport, userAgent, hasTouch } = devices["Pixel 7"];
test.use({ viewport, userAgent, hasTouch, deviceScaleFactor: 1 });

test.beforeEach(async () => {
    test.setTimeout(150_000);
    test.skip(!(await isPrintifyAuthorised()), PRINTIFY_SKIP_REASON);
});

test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === testInfo.expectedStatus) return;
    if (page.isClosed()) return;
    const name = testInfo.title.replace(/\W+/g, "-").slice(0, 30);
    await shot(page, `9-failed-${name}`);
});

/** The image stays hidden until it has loaded. */
async function waitForImage(page: Page) {
    await expect(page.getByAltText("Product Image").first()).toBeVisible({
        timeout: 45_000,
    });
}

async function waitForMockup(page: Page) {
    const width = () =>
        page.evaluate(() => document.documentElement.scrollWidth);
    await expect(page.getByRole("button", { name: "Buy now" })).toBeVisible({
        timeout: 60_000,
    });
    await waitForImage(page);
    // Nothing may be wider than the phone's screen.
    await expect.poll(width).toBeLessThanOrEqual(viewport.width);
}

async function buyAndConfirm(
    page: Page,
    country: CountryCode,
    shots: { stripe: string; filled: string; done: string },
) {
    await page.getByRole("button", { name: "Buy now" }).click();
    const form = await waitForTestCheckout(page);
    await shot(page, shots.stripe);
    await fillTestCard(form, country);
    await shot(page, shots.filled);
    await submitPayment(form);
    await page.waitForURL(/payment\/success/, { timeout: 60_000 });
    await expect(page.getByText("Your order has been confirmed!")).toBeVisible({
        timeout: 60_000,
    });
    // Only a test order links here. A real Printify order has a tracking page.
    await expect(
        page.getByRole("link", { name: "Track order" }),
    ).toHaveAttribute("href", "/support");
    await page.setViewportSize(viewport);
    await shot(page, shots.done);
}

test("GB: prompt to paid order, with a transparent AI design on a T shirt", async ({
    page,
}) => {
    await mockCountry(page, "GB");
    await page.goto("/");
    await shot(page, "1-1-home");

    await page.getByRole("button", { name: "Get started" }).click();
    const prompt = page.getByPlaceholder("Example: An astronaut playing");
    await prompt.fill("A cheerful cartoon fox playing an electric guitar");
    await shot(page, "1-2-prompt");

    await page.getByTestId("Generate Image Button").click();
    await page.getByRole("combobox").filter({ hasText: "Background" }).click();
    await page.getByRole("option", { name: "Background: Transparent" }).click();
    await shot(page, "1-3-options");
    await page.getByTestId("Continue Button").click();

    await page.waitForURL(/\/image\//, { timeout: 90_000 });
    await waitForImage(page);
    await shot(page, "1-4-image");

    await continueFromImagePage(page);
    await waitForMockup(page);
    await shot(page, "1-5-product");

    await buyAndConfirm(page, "GB", {
        stripe: "1-6-checkout",
        filled: "1-7-checkout-filled",
        done: "1-8-confirmed",
    });
});

test("US: a mug can be bought in dollars", async ({ page, request }) => {
    const imageId = await createTestImage(request);
    await mockCountry(page, "US");
    await page.goto(
        buildProductHref({ productType: "Mug", country: "US", imageId }),
    );
    await waitForMockup(page);
    await expect(page.getByText(/^\$\d+$/)).toBeVisible();
    await buyAndConfirm(page, "US", {
        stripe: "2-1-us-checkout",
        filled: "2-2-us-checkout-filled",
        done: "2-3-us-confirmed",
    });
});

let testImage: Promise<string> | undefined;
/** One stock image shared by all tests in the run: no AI cost. */
function createTestImage(request: APIRequestContext): Promise<string> {
    testImage ??= (async () => {
        const response = await request.post("/api/images/generate", {
            data: { prompt: "test prompt", country: "GB" },
        });
        expect(response.status()).toBe(201);
        return (await response.json()).id;
    })();
    return testImage;
}

for (const country of ["GB", "US"] as const) {
    getEnabledProductsForCountry(country).forEach(({ displayName }, index) => {
        test(`${country}: ${displayName} shows the design and opens Stripe`, async ({
            page,
            request,
        }) => {
            const imageId = await createTestImage(request);
            await mockCountry(page, country);
            await page.goto(
                buildProductHref({
                    productType: displayName,
                    country,
                    imageId,
                }),
            );
            await waitForMockup(page);
            await shot(
                page,
                `${country === "GB" ? 3 : 4}-${index + 1}-${country}-${displayName.replace(/\W/g, "")}`,
            );
            await page.getByRole("button", { name: "Buy now" }).click();
            await waitForTestCheckout(page);
        });
    });
}
