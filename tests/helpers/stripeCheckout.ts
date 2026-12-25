import { expect, Frame, Page } from "@playwright/test";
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

const EMAIL = "#linkAuthentication-emailInput";

/** Stripe draws the whole form inside one of several unnamed iframes. */
async function findForm(page: Page): Promise<Frame> {
    let form: Frame | undefined;
    await expect(async () => {
        for (const frame of page.frames()) {
            if (await frame.locator(EMAIL).count()) form = frame;
        }
        expect(form, "Stripe's payment form").toBeDefined();
    }).toPass({ timeout: 40_000 });
    return form!;
}

/** Waits for Stripe's page and refuses to go on unless it is in test mode. */
export async function waitForTestCheckout(page: Page): Promise<Frame> {
    await page.waitForURL(/checkout\.stripe\.com/, { timeout: 45_000 });
    expect(page.url(), "Stripe must be in test mode").toContain("cs_test_");
    // Stripe draws the form too narrow at phone size in a test browser.
    await page.setViewportSize({ width: 1100, height: 1100 });
    const form = await findForm(page);
    await expect(form.locator(EMAIL)).toBeVisible({ timeout: 20_000 });
    return form;
}

/** Fills in Stripe's published test card. */
export async function fillTestCard(form: Frame, country: CountryCode) {
    const address = ADDRESSES[country];
    const field = (name: string) => form.locator(`#${name}Input`);

    // A new address each time: a known one opens Stripe Link's sign-in, which
    // blocks the Pay button. No email is sent for test orders.
    await field("linkAuthentication-email").fill(
        `e2e-${Date.now()}@example.com`,
    );
    await field("shippingAddress-name").fill("Test Customer");
    await field("shippingAddress-addressLine1").fill(address.line1);
    await field("shippingAddress-addressLine1").press("Escape");
    await field("shippingAddress-locality").fill(address.city);
    if ("state" in address) {
        await field("shippingAddress-administrativeArea").selectOption(
            address.state,
        );
    }
    await field("shippingAddress-postalCode").fill(address.postcode);

    await field("payment-number").fill("4242424242424242");
    await field("payment-expiry").fill("12 / 40");
    await field("payment-cvc").fill("123");

    // "Save my info with Link" would ask for a phone number.
    const saveInfo = field("payment-linkOptIn");
    if (await saveInfo.isChecked().catch(() => false)) {
        await saveInfo.dispatchEvent("click");
        await expect(saveInfo).not.toBeChecked();
    }
}

export async function submitPayment(form: Frame) {
    await form.getByTestId("payment-form-submit-button").click();
}
