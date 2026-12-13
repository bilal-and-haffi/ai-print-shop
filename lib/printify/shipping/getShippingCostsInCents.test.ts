import { getShippingCostInCents } from "./getShippingCostsInCents";

// These call the live Printify API. When Printify rejects the token the
// result says nothing about this code, so skip loudly instead of failing.
// See tickets/001-printify-token-in-vercel.md.
let printifyAuthCheck: Promise<boolean> | undefined;
function printifyAuthorised(): Promise<boolean> {
    printifyAuthCheck ??= fetch("https://api.printify.com/v1/shops.json", {
        headers: { Authorization: `Bearer ${process.env.PRINTIFY_API_TOKEN}` },
    })
        .then((response) => {
            if (!response.ok) {
                console.warn(
                    `SKIPPED: Printify rejected PRINTIFY_API_TOKEN (HTTP ${response.status}).`,
                );
            }
            return response.ok;
        })
        .catch(() => false);
    return printifyAuthCheck;
}

describe("getShippingCostInCents", () => {
    it("should return a GB shipping cost for t shirt from t shirt and sons", async () => {
        if (!(await printifyAuthorised())) return;
        const shippingCost = await getShippingCostInCents({
            blueprint_id: 145,
            print_provider_id: 6,
            deliveryCountry: "GB",
        });
        // Live Printify price (was 349, 359 in Dec 2026): only sanity-check it.
        expect(shippingCost).toBeGreaterThan(200);
        expect(shippingCost).toBeLessThan(1000);
    });

    it("should return value for us print provider delivering to US", async () => {
        if (!(await printifyAuthorised())) return;
        const shippingCost = await getShippingCostInCents({
            blueprint_id: 145,
            print_provider_id: 29,
            deliveryCountry: "US",
        });
        // Live Printify price (was 399, 449 in Dec 2026): only sanity-check it.
        expect(shippingCost).toBeGreaterThan(200);
        expect(shippingCost).toBeLessThan(1000);
    });
});
