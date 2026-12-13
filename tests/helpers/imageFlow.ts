import { expect, Page } from "@playwright/test";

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
        if (!token) return false;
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
    "Printify rejected PRINTIFY_API_TOKEN, see tickets/001-printify-token-in-vercel.md";

/** Pretend the visitor is in the given country (the app asks /api/country). */
export async function mockCountry(page: Page, country: string) {
    await page.route("**/api/country", (route) =>
        route.fulfill({ json: { country } }),
    );
}

/**
 * On /image/..., wait for either the generated image (Continue button) or the
 * error page, and fail straight away with the reason if it is the error page.
 */
export async function continueFromImagePage(page: Page) {
    await page.waitForURL(/image/);
    const continueButton = page.getByRole("button", { name: "Continue" });
    const errorHeading = page.getByRole("heading", {
        name: "Sorry, we couldn't create your image.",
    });
    await expect(continueButton.or(errorHeading)).toBeVisible({
        timeout: 60_000,
    });
    if (await errorHeading.isVisible()) {
        throw new Error(
            "The /image page showed its error page; check the server logs (Printify upload or AI generation failed).",
        );
    }
    await continueButton.click();
}
