jest.mock("@/db/client", () => ({
    client: { unsafe: jest.fn() },
    dbClient: {},
}));
jest.mock("@/db/printifyProduct", () => ({
    getCachedPrintifyProduct: jest.fn(),
    upsertCachedPrintifyProduct: jest.fn(),
    deleteCachedPrintifyProduct: jest.fn(),
}));
jest.mock("../service", () => ({
    retrieveAProduct: jest.fn(),
}));
jest.mock("./createPrintifyProduct", () => ({
    createPrintifyProduct: jest.fn(),
}));
jest.mock("./updatePrintifyProductPlacement", () => ({
    updatePrintifyProductPlacement: jest.fn(),
}));

import {
    deleteCachedPrintifyProduct,
    getCachedPrintifyProduct,
    upsertCachedPrintifyProduct,
} from "@/db/printifyProduct";
import { PrintifyApiError } from "../client";
import { retrieveAProduct } from "../service";
import { createPrintifyProduct } from "./createPrintifyProduct";
import { getOrCreatePrintifyProduct } from "./getOrCreatePrintifyProduct";
import { updatePrintifyProductPlacement } from "./updatePrintifyProductPlacement";
import { Variant } from "@/interfaces/Printify/Variant";

const catalogVariants: Variant[] = [
    {
        id: 101,
        title: "Black / L",
        options: { color: "Black", size: "L" },
        placeholders: [
            { position: "front", height: 2400, width: 2400 },
            { position: "back", height: 2400, width: 2400 },
        ],
    },
];

const fakeProduct = {
    id: "prod_1",
    title: "Neon tiger",
    blueprint_id: 145,
    print_provider_id: 6,
    variants: [{ id: 101, cost: 1000, is_available: true }],
    images: [
        { src: "https://images-api.printify.com/1.png", variant_ids: [101] },
    ],
};

describe("getOrCreatePrintifyProduct", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (upsertCachedPrintifyProduct as jest.Mock).mockResolvedValue(undefined);
        (deleteCachedPrintifyProduct as jest.Mock).mockResolvedValue(undefined);
    });

    it("creates a Printify product once and upserts cache row on cache miss", async () => {
        (getCachedPrintifyProduct as jest.Mock).mockResolvedValue(undefined);
        (createPrintifyProduct as jest.Mock).mockResolvedValue(fakeProduct);

        const result = await getOrCreatePrintifyProduct({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
            catalogVariants,
            prompt: "Neon tiger",
            position: "front",
            scale: 0.7,
            x: 0.5,
            y: 0.5,
        });

        expect(result).toBe(fakeProduct);
        expect(createPrintifyProduct).toHaveBeenCalledTimes(1);
        expect(upsertCachedPrintifyProduct).toHaveBeenCalledWith({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
            printifyProductId: "prod_1",
            position: "front",
            scale: 0.7,
            x: 0.5,
            y: 0.5,
        });
        expect(retrieveAProduct).not.toHaveBeenCalled();
    });

    it("retrieves cached product and skips creation when placement matches", async () => {
        (getCachedPrintifyProduct as jest.Mock).mockResolvedValue({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
            printifyProductId: "prod_1",
            position: "front",
            scale: 0.7,
            x: 0.5,
            y: 0.5,
        });
        (retrieveAProduct as jest.Mock).mockResolvedValue(fakeProduct);

        const result = await getOrCreatePrintifyProduct({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
            catalogVariants,
            prompt: "Neon tiger",
            position: "front",
            scale: 0.7,
            x: 0.5,
            y: 0.5,
        });

        expect(result).toBe(fakeProduct);
        expect(retrieveAProduct).toHaveBeenCalledWith("prod_1");
        expect(createPrintifyProduct).not.toHaveBeenCalled();
        expect(updatePrintifyProductPlacement).not.toHaveBeenCalled();
    });

    it("updates placement in place via PUT when cached placement differs", async () => {
        (getCachedPrintifyProduct as jest.Mock).mockResolvedValue({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
            printifyProductId: "prod_1",
            position: "front",
            scale: 0.7,
            x: 0.5,
            y: 0.5,
        });
        const updatedProduct = { ...fakeProduct, updated_at: "now" };
        // 999 is a variant Printify added by itself.
        (retrieveAProduct as jest.Mock).mockResolvedValue({
            ...fakeProduct,
            variants: [...fakeProduct.variants, { id: 999 }],
        });
        (updatePrintifyProductPlacement as jest.Mock).mockResolvedValue(
            updatedProduct,
        );

        const result = await getOrCreatePrintifyProduct({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
            catalogVariants,
            prompt: "Neon tiger",
            position: "back",
            scale: 0.9,
            x: 0.4,
            y: 0.6,
        });

        expect(result).toBe(updatedProduct);
        expect(updatePrintifyProductPlacement).toHaveBeenCalledWith({
            productId: "prod_1",
            printifyImageId: "img_1",
            variantIds: [101, 999],
            position: "back",
            scale: 0.9,
            x: 0.4,
            y: 0.6,
        });
        expect(upsertCachedPrintifyProduct).toHaveBeenCalledWith({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
            printifyProductId: "prod_1",
            position: "back",
            scale: 0.9,
            x: 0.4,
            y: 0.6,
        });
        expect(createPrintifyProduct).not.toHaveBeenCalled();
    });

    it("deletes stale cache row and recreates product when Printify returns 404", async () => {
        (getCachedPrintifyProduct as jest.Mock).mockResolvedValue({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
            printifyProductId: "deleted_prod",
            position: "front",
            scale: 0.7,
            x: 0.5,
            y: 0.5,
        });
        (retrieveAProduct as jest.Mock).mockRejectedValue(
            new PrintifyApiError("GET", "/products/deleted_prod.json", 404, {}),
        );
        (createPrintifyProduct as jest.Mock).mockResolvedValue(fakeProduct);

        const result = await getOrCreatePrintifyProduct({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
            catalogVariants,
            prompt: "Neon tiger",
            position: "front",
            scale: 0.7,
            x: 0.5,
            y: 0.5,
        });

        expect(result).toBe(fakeProduct);
        expect(deleteCachedPrintifyProduct).toHaveBeenCalledWith({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
        });
        expect(createPrintifyProduct).toHaveBeenCalledTimes(1);
        expect(upsertCachedPrintifyProduct).toHaveBeenCalledWith(
            expect.objectContaining({ printifyProductId: "prod_1" }),
        );
    });

    it("recreates a cached product that belongs to another shop", async () => {
        (getCachedPrintifyProduct as jest.Mock).mockResolvedValue({
            printifyProductId: "other_shop",
            position: "front",
            scale: 0.7,
            x: 0.5,
            y: 0.5,
        });
        (retrieveAProduct as jest.Mock).mockRejectedValue(
            new PrintifyApiError("GET", "/x", 400, { code: 8104 }),
        );
        (createPrintifyProduct as jest.Mock).mockResolvedValue(fakeProduct);

        const result = await getOrCreatePrintifyProduct({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
            catalogVariants,
            prompt: "Neon tiger",
            scale: 0.7,
            x: 0.5,
            y: 0.5,
        });

        expect(result).toBe(fakeProduct);
        expect(deleteCachedPrintifyProduct).toHaveBeenCalledTimes(1);
    });
});
