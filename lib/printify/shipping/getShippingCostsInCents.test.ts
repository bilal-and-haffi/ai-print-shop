import {
    getShippingCostInCents,
    getShippingCostsInCents,
} from "./getShippingCostsInCents";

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
            variantId: 38153,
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
            variantId: 38153,
            blueprint_id: 145,
            print_provider_id: 29,
            deliveryCountry: "US",
        });
        // Live Printify price (was 399, 449 in Dec 2026): only sanity-check it.
        expect(shippingCost).toBeGreaterThan(200);
        expect(shippingCost).toBeLessThan(1000);
    });
});

describe("getShippingCostInCents with Printify's answer faked", () => {
    const rate = (
        variantId: number,
        code: string,
        amount: number,
        currency = "USD",
    ) => ({
        attributes: {
            variantId,
            country: { code },
            shippingCost: { firstItem: { amount, currency } },
        },
    });
    const answer = (data: unknown[]) =>
        jest
            .spyOn(global, "fetch")
            .mockImplementation(
                async () => new Response(JSON.stringify({ data })),
            );
    const canvas = {
        blueprint_id: 937,
        print_provider_id: 105,
        deliveryCountry: "GB" as const,
    };
    afterEach(() => jest.restoreAllMocks());

    it("uses the size's own standard rate, not the first in the list", async () => {
        const fetched = answer([
            rate(114700, "GB", 12929),
            rate(95209, "US", 1119),
            rate(95209, "GB", 779),
        ]);
        expect(
            await getShippingCostInCents({ ...canvas, variantId: 95209 }),
        ).toBe(779);
        expect(String(fetched.mock.calls[0][0])).toContain(
            "/shipping/standard.json",
        );
    });

    it("refuses a size that can't be delivered there", async () => {
        answer([rate(1, "GB", 779), rate(2, "US", 1119)]);
        await expect(
            getShippingCostInCents({ ...canvas, variantId: 2 }),
        ).rejects.toThrow("can't be delivered to GB");
    });

    it("refuses another currency and an empty list", async () => {
        answer([rate(1, "GB", 779, "EUR")]);
        await expect(getShippingCostsInCents(canvas)).rejects.toThrow("EUR");
        answer([]);
        await expect(getShippingCostsInCents(canvas)).rejects.toThrow(
            "No delivery to GB",
        );
    });
});
