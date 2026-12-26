import { APIRequestContext, expect, Page } from "@playwright/test";

let printifyAuthCheck: Promise<boolean> | undefined;

/**
 * Every image/product flow uploads to Printify. When the Printify token the
 * app runs with is rejected, those tests can only time out, so check it once
 * per worker and let callers skip with a clear reason instead.
 * See tickets/001-printify-token-in-vercel.md.
 */
export function isPrintifyAuthorised(): Promise<boolean> {
    printifyAuthCheck ??= (async () => {
        const token = process.env.PRINTIFY_API_TOKEN;
        if (!token) {
            console.warn(
                "PRINTIFY_API_TOKEN is empty; skipping image flow tests. This does not mean Printify rejected it.",
            );
            return false;
        }
        try {
            const response = await fetch(
                "https://api.printify.com/v1/shops.json",
                { headers: { Authorization: `Bearer ${token}` } },
            );
            if (!response.ok) {
                console.warn(
                    `Printify rejected the app's token (HTTP ${response.status}); skipping image flow tests.`,
                );
            }
            return response.ok;
        } catch (error) {
            console.warn({ msg: "Could not reach Printify", error });
            return false;
        }
    })();
    return printifyAuthCheck;
}

export const PRINTIFY_SKIP_REASON =
    "PRINTIFY_API_TOKEN is missing or rejected, see tickets/001-printify-token-in-vercel.md";

/** Pretend the visitor is in the given country (SSR header + /api/country). */
export async function mockCountry(page: Page, country: string) {
    await page.route("**/*", (route) => {
        const url = route.request().url();
        try {
            const { hostname } = new URL(url);
            if (
                hostname === "127.0.0.1" ||
                hostname === "localhost" ||
                hostname.endsWith("ai-print-shop.com") ||
                hostname.endsWith(".vercel.app")
            ) {
                return route.continue({
                    headers: {
                        ...route.request().headers(),
                        "x-vercel-ip-country": country,
                    },
                });
            }
        } catch {
            // ignore non-HTTP URLs
        }
        return route.continue();
    });
    await page.route("**/api/country", (route) =>
        route.fulfill({ json: { country } }),
    );
}

/**
 * After submitting /create, wait for either navigation to /image/[imageId] or
 * a fast failure alert/block dialog on /create, then click Continue.
 */
export async function continueFromImagePage(page: Page) {
    await page.waitForFunction(
        () =>
            window.location.pathname.startsWith("/image/") ||
            Boolean(document.querySelector('p[role="alert"]')) ||
            Boolean(document.querySelector('[role="alertdialog"]')),
        undefined,
        { timeout: 60_000 },
    );

    const errorAlert = page.locator('p[role="alert"]');
    if (await errorAlert.isVisible()) {
        const message = await errorAlert.textContent();
        throw new Error(
            `Image generation failed on /create: ${message ?? "unknown error"}`,
        );
    }

    const blockedDialog = page.getByRole("alertdialog");
    if (await blockedDialog.isVisible()) {
        throw new Error("Image prompt was unexpectedly blocked on /create.");
    }

    await page.waitForURL(/\/image\//, { timeout: 10_000 });
    const continueButton = page.getByRole("button", { name: "Continue" });
    await expect(continueButton).toBeVisible({ timeout: 30_000 });
    await continueButton.click();
}

let testImage: Promise<string> | undefined;
/** One stock image shared by all tests in the run: no AI cost. */
export function createTestImage(request: APIRequestContext): Promise<string> {
    testImage ??= (async () => {
        const response = await request.post("/api/images/generate", {
            data: { prompt: "test prompt", country: "GB" },
        });
        expect(response.status()).toBe(201);
        return (await response.json()).id;
    })();
    return testImage;
}
