jest.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
jest.mock("@/db/printifyProduct", () => ({
    getCachedPrintifyProduct: jest.fn(),
}));
jest.mock("@/lib/printify/service", () => ({ retrieveAProduct: jest.fn() }));
jest.mock("@/lib/printify/shipping/getShippingCostsInCents", () => ({
    getShippingCostInCents: jest.fn().mockResolvedValue(400),
}));
jest.mock("@/lib/currency/getGBPToUSDRate", () => ({
    getGBPToUSDRate: jest.fn().mockResolvedValue(1.3),
}));

import { getCachedPrintifyProduct } from "@/db/printifyProduct";
import { retrieveAProduct } from "@/lib/printify/service";
import { computeSellingPriceFromInputs } from "./calculateVariantPrice";
import { getFromPrice } from "./getFromPrice";

const getRow = getCachedPrintifyProduct as jest.Mock;
const getProduct = retrieveAProduct as jest.Mock;

describe("getFromPrice", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, "warn").mockImplementation(() => undefined);
    });

    it("prices the cheapest version that can be bought", async () => {
        getRow.mockResolvedValue({ printifyProductId: "p" });
        getProduct.mockResolvedValue({
            variants: [
                { cost: 100, is_available: false },
                { cost: 2500 },
                { cost: 1500, is_available: true },
            ],
        });

        expect(await getFromPrice({ productType: "Mug", country: "GB" })).toBe(
            computeSellingPriceFromInputs({
                variantCostInCents: 1500,
                shippingCostInCents: 400,
                gbpToUsdRate: 1.3,
                country: "GB",
            }),
        );
    });

    it.each([
        ["there is no product yet", undefined],
        ["Printify is down", { printifyProductId: "p" }],
    ])("shows no price when %s", async (_, row) => {
        getRow.mockResolvedValue(row);
        getProduct.mockRejectedValue(new Error("down"));
        expect(
            await getFromPrice({ productType: "Mug", country: "GB" }),
        ).toBeUndefined();
    });
});
