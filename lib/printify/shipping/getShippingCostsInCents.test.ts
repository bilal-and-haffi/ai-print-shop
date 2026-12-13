import { getShippingCostInCents } from "./getShippingCostsInCents";

describe("getShippingCostInCents", () => {
    it("should return a GB shipping cost for t shirt from t shirt and sons", async () => {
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
