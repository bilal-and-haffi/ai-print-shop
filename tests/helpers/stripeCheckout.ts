import { expect, Page } from "@playwright/test";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";

const ADDRESSES = {
    GB: { line1: "1 High Street", city: "Boston", postcode: "PE21 6NH" },
    US: {
        line1: "1 Main Street",
        city: "Raleigh",
        postcode: "27601",
        state: "NC",
    },
};

/** Waits for Stripe's page and refuses to go on unless it is in test mode. */
export async function waitForTestCheckout(page: Page) {
    await page.waitForURL(/checkout\.stripe\.com/, { timeout: 45_000 });
    expect(page.url(), "Stripe must be in test mode").toContain("cs_test_");
    await expect(page.locator("#email")).toBeVisible({ timeout: 30_000 });
}

/** Pays with Stripe's published test card. */
export async function payWithTestCard(page: Page, country: CountryCode) {
    const address = ADDRESSES[country];
    // Order emails are never sent to this address.
    await page.locator("#email").fill("do-not-send@ai-print-shop.com");
    await page.locator("#shippingName").fill("Test Customer");

    const manual = page.getByText("Enter address manually");
    if (await manual.isVisible().catch(() => false)) await manual.click();
    await page.locator("#shippingAddressLine1").fill(address.line1);
    await page.keyboard.press("Escape");
    await page.locator("#shippingLocality").fill(address.city);
    await page.locator("#shippingPostalCode").fill(address.postcode);
    if ("state" in address) {
        await page
            .locator("#shippingAdministrativeArea")
            .selectOption(address.state);
    }

    const card = page.locator("#cardNumber");
    if (!(await card.isVisible())) {
        await page
            .getByTestId("card-accordion-item-button")
            .click({ force: true });
    }
    await card.fill("4242424242424242");
    await page.locator("#cardExpiry").fill("12 / 40");
    await page.locator("#cardCvc").fill("123");

    const saveInfo = page.locator("#enableStripePass");
    if (await saveInfo.isChecked().catch(() => false)) {
        await saveInfo.uncheck({ force: true });
    }
}

export async function submitPayment(page: Page) {
    await page.getByTestId("hosted-payment-submit-button").click();
}
