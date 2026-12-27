jest.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
jest.mock("@/db/printifyProduct", () => ({
    getCachedPrintifyProduct: jest.fn(),
}));
jest.mock("@/lib/printify/service", () => ({ retrieveAProduct: jest.fn() }));
jest.mock("@/lib/printify/shipping/getShippingCostsInCents", () => ({
    getShippingCostsInCents: jest
        .fn()
        .mockResolvedValue({ 1: 400, 2: 400, 3: 700, 4: 13000 }),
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

    it("prices the cheapest version with its own delivery", async () => {
        getRow.mockResolvedValue({ printifyProductId: "p" });
        getProduct.mockResolvedValue({
            variants: [
                { id: 1, cost: 100, is_available: false },
                { id: 2, cost: 2500 },
                { id: 3, cost: 1500, is_available: true },
                { id: 4, cost: 1400, is_available: true },
                { id: 5, cost: 100, is_available: true }, // no delivery
            ],
        });

        expect(await getFromPrice({ productType: "Mug", country: "GB" })).toBe(
            computeSellingPriceFromInputs({
                variantCostInCents: 1500,
                shippingCostInCents: 700,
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
