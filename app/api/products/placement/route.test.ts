jest.mock("@/db/client", () => ({
    client: { unsafe: jest.fn() },
    dbClient: {},
}));
jest.mock("@/lib/env/server", () => ({
    envServer: {
        DATABASE_URL: "postgres://user:pass@localhost:5432/db",
        FREE_CURRENCY_API_KEY: "foo",
        PRINTIFY_API_TOKEN: "foo",
        SHOP_ID: "foo",
        STRIPE_SECRET_KEY: "foo",
        FEEDBACK_EMAIL_TO: "feedback@ai-print-shop.com",
        VERCEL_ENV: "production",
        RESEND_API_KEY: "foo",
        CI: undefined,
    },
}));
jest.mock("@/lib/security/botId", () => ({
    verifyNotBot: jest.fn(),
}));
jest.mock("@/lib/security/rateLimit", () => ({
    consumeRateLimit: jest.fn(),
    getClientIp: jest.fn(() => "198.51.100.10"),
    hashClientIp: jest.fn(() => "hashed-ip"),
}));
jest.mock("@/db/printifyProduct", () => ({
    getCachedPrintifyProduct: jest.fn(),
    upsertCachedPrintifyProduct: jest.fn(),
}));
jest.mock("@/lib/printify/service", () => ({
    retrieveAProduct: jest.fn(),
}));
jest.mock("@/lib/printify/fetchProductVariants", () => ({
    fetchProductVariants: jest.fn(),
}));
jest.mock("@/lib/printify/product/updatePrintifyProductPlacement", () => ({
    updatePrintifyProductPlacement: jest.fn(),
}));

import { NextRequest } from "next/server";
import { PUT } from "./route";
import { verifyNotBot } from "@/lib/security/botId";
import { consumeRateLimit } from "@/lib/security/rateLimit";
import {
    getCachedPrintifyProduct,
    upsertCachedPrintifyProduct,
} from "@/db/printifyProduct";
import { retrieveAProduct } from "@/lib/printify/service";
import { fetchProductVariants } from "@/lib/printify/fetchProductVariants";
import { updatePrintifyProductPlacement } from "@/lib/printify/product/updatePrintifyProductPlacement";

function makeRequest(body: unknown): NextRequest {
    return new NextRequest(
        "https://www.ai-print-shop.com/api/products/placement",
        {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        },
    );
}

const mockTeeProduct = {
    id: "prod_tee",
    blueprint_id: 145,
    print_provider_id: 6,
    variants: [{ id: 101 }],
    print_areas: [
        {
            variant_ids: [101],
            placeholders: [{ position: "front", images: [{ id: "img_1" }] }],
        },
    ],
    images: [
        {
            src: "https://images-api.printify.com/updated.png",
            variant_ids: [101],
            position: "back",
            is_default: true,
        },
    ],
};

describe("PUT /api/products/placement", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (verifyNotBot as jest.Mock).mockResolvedValue({ allowed: true });
        (consumeRateLimit as jest.Mock).mockResolvedValue({ allowed: true });
        (getCachedPrintifyProduct as jest.Mock).mockResolvedValue({
            printifyProductId: "prod_tee",
        });
        (retrieveAProduct as jest.Mock).mockResolvedValue(mockTeeProduct);
        (fetchProductVariants as jest.Mock).mockResolvedValue([
            {
                id: 101,
                title: "Black / L",
                options: { color: "Black", size: "L" },
                placeholders: [
                    { position: "front", height: 2400, width: 2400 },
                    { position: "back", height: 2400, width: 2400 },
                ],
            },
        ]);
        (updatePrintifyProductPlacement as jest.Mock).mockResolvedValue(
            mockTeeProduct,
        );
        (upsertCachedPrintifyProduct as jest.Mock).mockResolvedValue(undefined);
    });

    it("returns 403 when BotID flags the request", async () => {
        (verifyNotBot as jest.Mock).mockResolvedValue({ allowed: false });

        const res = await PUT(
            makeRequest({
                productId: "prod_tee",
                imageId: "img_1",
                country: "GB",
                productType: "T Shirt",
                position: "back",
                scale: 0.7,
                x: 0.5,
                y: 0.5,
            }),
        );
        expect(res.status).toBe(403);
        expect(updatePrintifyProductPlacement).not.toHaveBeenCalled();
    });

    it("returns 400 for out-of-range scale or unsupported position like back on a Mug", async () => {
        const badScale = await PUT(
            makeRequest({
                productId: "prod_tee",
                imageId: "img_1",
                country: "GB",
                productType: "T Shirt",
                position: "front",
                scale: 1.5,
                x: 0.5,
                y: 0.5,
            }),
        );
        expect(badScale.status).toBe(400);

        (getCachedPrintifyProduct as jest.Mock).mockResolvedValue({
            printifyProductId: "prod_mug",
        });
        (retrieveAProduct as jest.Mock).mockResolvedValue({
            ...mockTeeProduct,
            id: "prod_mug",
            blueprint_id: 1302,
            print_provider_id: 72,
        });
        (fetchProductVariants as jest.Mock).mockResolvedValue([
            {
                id: 201,
                title: "Black / 11oz",
                options: { color: "Black", size: "11oz" },
                placeholders: [
                    { position: "front", height: 1000, width: 1000 },
                ],
            },
        ]);

        const badMugPosition = await PUT(
            makeRequest({
                productId: "prod_mug",
                imageId: "img_1",
                country: "GB",
                productType: "Mug",
                position: "back",
                scale: 0.7,
                x: 0.5,
                y: 0.5,
            }),
        );
        expect(badMugPosition.status).toBe(400);
        expect(updatePrintifyProductPlacement).not.toHaveBeenCalled();
    });

    it("returns 403 when productId does not match cached design", async () => {
        (getCachedPrintifyProduct as jest.Mock).mockResolvedValue({
            printifyProductId: "prod_other",
        });

        const res = await PUT(
            makeRequest({
                productId: "prod_tee",
                imageId: "img_1",
                country: "GB",
                productType: "T Shirt",
                position: "back",
                scale: 0.7,
                x: 0.5,
                y: 0.5,
            }),
        );
        expect(res.status).toBe(403);
        expect(updatePrintifyProductPlacement).not.toHaveBeenCalled();
    });

    it("updates placement via PUT, persists cache, and returns fresh images", async () => {
        const res = await PUT(
            makeRequest({
                productId: "prod_tee",
                imageId: "img_1",
                country: "GB",
                productType: "T Shirt",
                position: "back",
                scale: 0.8,
                x: 0.4,
                y: 0.6,
            }),
        );

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json).toEqual({
            images: mockTeeProduct.images,
            placement: { position: "back", scale: 0.8, x: 0.4, y: 0.6 },
        });
        expect(updatePrintifyProductPlacement).toHaveBeenCalledWith({
            productId: "prod_tee",
            printifyImageId: "img_1",
            variantIds: [101],
            position: "back",
            scale: 0.8,
            x: 0.4,
            y: 0.6,
        });
        expect(upsertCachedPrintifyProduct).toHaveBeenCalledWith({
            printifyImageId: "img_1",
            blueprintId: 145,
            printProviderId: 6,
            printifyProductId: "prod_tee",
            position: "back",
            scale: 0.8,
            x: 0.4,
            y: 0.6,
        });
    });
});
