jest.mock("@/db/image", () => ({
    getPromptFromImageIdOrRemovedBackgroundImageId: jest.fn(),
    updateImageTableWithPrintifyImageId: jest.fn(),
}));
jest.mock("@/lib/currency/getGBPToUSDRate", () => ({
    getGBPToUSDRate: jest.fn().mockResolvedValue(1.3),
}));
jest.mock("@/lib/pricing/calculateVariantPrice", () => ({
    computeSellingPriceFromInputs: jest.fn(() => 22),
}));
jest.mock("@/lib/printify/fetchProductVariants", () => ({
    fetchProductVariants: jest.fn().mockResolvedValue([]),
}));
jest.mock("@/lib/printify/product/getOrCreatePrintifyProduct", () => ({
    getOrCreatePrintifyProduct: jest.fn(),
}));
jest.mock("@/lib/printify/shipping/getShippingCostsInCents", () => ({
    getShippingCostInCents: jest.fn().mockResolvedValue(400),
}));
jest.mock("@/components/country/CountryPicker", () => ({
    CountryPicker: () => null,
}));
jest.mock("@/components/country/CountrySetter", () => ({
    CountrySetter: () => null,
}));
jest.mock("@/components/product/ProductDetails", () => ({
    ProductDetails: () => null,
}));
jest.mock("@/components/product/ProductSwitcher", () => ({
    ProductSwitcher: () => null,
}));
jest.mock("@/lib/stripe/createCheckoutSession", () => ({}));

import { renderToStaticMarkup } from "react-dom/server";
import { getPromptFromImageIdOrRemovedBackgroundImageId } from "@/db/image";
import { examples } from "@/lib/examples";
import { fetchProductVariants } from "@/lib/printify/fetchProductVariants";
import { getOrCreatePrintifyProduct } from "@/lib/printify/product/getOrCreatePrintifyProduct";
import ProductTypePage from "./page";

const getPrompt = getPromptFromImageIdOrRemovedBackgroundImageId as jest.Mock;
const getProduct = getOrCreatePrintifyProduct as jest.Mock;

async function render(searchParams: Record<string, string | string[]>) {
    return renderToStaticMarkup(
        await ProductTypePage({
            params: Promise.resolve({ productType: "T%20Shirt" }),
            searchParams: Promise.resolve(searchParams) as never,
        }),
    );
}

describe("product page", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, "warn").mockImplementation(() => undefined);
        getProduct.mockResolvedValue({ id: "prod_1", variants: [] });
    });

    it.each([
        ["missing", { country: "GB" }],
        ["empty", { country: "GB", imageId: "" }],
        ["repeated", { country: "GB", imageId: ["a", "b"] }],
        ["missing along with the country", {}],
    ])("shows the friendly page when imageId is %s", async (_, params) => {
        const html = await render(params as Record<string, string>);

        expect(html).toContain("find that design");
        expect(getPrompt).not.toHaveBeenCalled();
        expect(getProduct).not.toHaveBeenCalled();
    });

    it("shows the friendly page for an unknown imageId without calling Printify", async () => {
        getPrompt.mockResolvedValue(null);

        const html = await render({ country: "GB", imageId: "nope" });

        expect(html).toContain("find that design");
        expect(html).toContain('href="/create?country=GB"');
        expect(html).not.toContain("XXPromptXX");
        expect(fetchProductVariants).not.toHaveBeenCalled();
        expect(getProduct).not.toHaveBeenCalled();
    });

    it("loads the product for a known imageId", async () => {
        getPrompt.mockResolvedValue("Neon tiger");

        const html = await render({ country: "GB", imageId: "img_1" });

        expect(html).not.toContain("find that design");
        expect(getProduct).toHaveBeenCalledWith(
            expect.objectContaining({
                printifyImageId: "img_1",
                prompt: "Neon tiger",
            }),
        );
    });

    it.each(examples.map((e) => [e.printifyImageId, e.prompt]))(
        "homepage example %s works without a database row",
        async (imageId, prompt) => {
            getPrompt.mockResolvedValue(null);

            const html = await render({ country: "GB", imageId });

            expect(html).not.toContain("find that design");
            expect(getProduct).toHaveBeenCalledWith(
                expect.objectContaining({ printifyImageId: imageId, prompt }),
            );
        },
    );
});
