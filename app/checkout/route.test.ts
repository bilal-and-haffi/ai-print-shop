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
        VERCEL_ENV: "development",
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
jest.mock("@/lib/printify/service", () => ({
    retrieveAProduct: jest.fn(),
}));
jest.mock("@/lib/pricing/calculateVariantPrice", () => {
    class PricingError extends Error {}
    return {
        PricingError,
        calculateAuthoritativeVariantPrice: jest.fn(),
    };
});
jest.mock("@/db/order", () => ({
    addNewOrder: jest.fn(),
    updateOrderSessionId: jest.fn(),
}));
jest.mock("@/lib/stripe/createCheckoutSession", () => ({
    createCheckoutSession: jest.fn(),
}));

import { NextRequest } from "next/server";
import { POST } from "./route";
import { verifyNotBot } from "@/lib/security/botId";
import { consumeRateLimit } from "@/lib/security/rateLimit";
import { retrieveAProduct } from "@/lib/printify/service";
import {
    calculateAuthoritativeVariantPrice,
    PricingError,
} from "@/lib/pricing/calculateVariantPrice";
import { addNewOrder, updateOrderSessionId } from "@/db/order";
import { createCheckoutSession } from "@/lib/stripe/createCheckoutSession";

const mockProduct = {
    id: "prod_123",
    title: "Cool Cat T-Shirt",
    blueprint_id: 145,
    print_provider_id: 6,
    variants: [
        {
            id: 111,
            cost: 1200,
            title: "Black / L",
            is_available: true,
        },
        {
            id: 222,
            cost: 1200,
            title: "White / XL",
            is_available: false,
        },
    ],
    images: [
        {
            src: "https://images-api.printify.com/mockup.png",
            variant_ids: [111],
        },
    ],
};

function makeRequest(body: unknown, referer?: string): NextRequest {
    return new NextRequest("https://www.ai-print-shop.com/checkout", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...(referer ? { referer } : {}),
        },
        body: JSON.stringify(body),
    });
}

describe("POST /checkout", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (verifyNotBot as jest.Mock).mockResolvedValue({ allowed: true });
        (consumeRateLimit as jest.Mock).mockResolvedValue({ allowed: true });
        (retrieveAProduct as jest.Mock).mockResolvedValue(mockProduct);
        (calculateAuthoritativeVariantPrice as jest.Mock).mockResolvedValue({
            amountInMajorUnits: 22,
            amountInMinorUnits: 2200,
        });
        (addNewOrder as jest.Mock).mockResolvedValue(99);
        (createCheckoutSession as jest.Mock).mockResolvedValue({
            id: "cs_test_1",
            url: "https://checkout.stripe.com/pay/cs_test_1",
        });
        (updateOrderSessionId as jest.Mock).mockResolvedValue(undefined);
    });

    it("never shows the legacy placeholder title at checkout", async () => {
        (retrieveAProduct as jest.Mock).mockResolvedValue({
            ...mockProduct,
            title: "XXPromptXX",
        });

        const res = await POST(
            makeRequest({
                productId: "prod_123",
                orderVariantId: 111,
                country: "GB",
            }),
        );

        expect(res.status).toBe(200);
        expect(createCheckoutSession).toHaveBeenCalledWith(
            expect.objectContaining({ orderTitle: "T Shirt" }),
        );
    });

    it("ignores client-supplied price and charges authoritative server-computed price", async () => {
        const res = await POST(
            makeRequest(
                {
                    productId: "prod_123",
                    orderVariantId: 111,
                    country: "GB",
                    price: 1,
                    order_title: "Hacked Title",
                },
                "https://www.ai-print-shop.com/product/T%20Shirt",
            ),
        );

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.url).toBe("https://checkout.stripe.com/pay/cs_test_1");

        expect(createCheckoutSession).toHaveBeenCalledWith(
            expect.objectContaining({
                totalStripePrice: 2200,
                orderTitle: "Cool Cat T-Shirt",
                orderVariantLabel: "Black / L",
                productType: "T Shirt",
                productId: "prod_123",
                orderVariantId: "111",
                internalOrderId: 99,
                country: "GB",
            }),
        );
    });

    it("returns 403 when BotID flags the request", async () => {
        (verifyNotBot as jest.Mock).mockResolvedValue({ allowed: false });

        const res = await POST(
            makeRequest({
                productId: "prod_123",
                orderVariantId: 111,
                country: "GB",
            }),
        );

        expect(res.status).toBe(403);
        expect(createCheckoutSession).not.toHaveBeenCalled();
    });

    it("returns 400 when variant does not exist or is unavailable", async () => {
        const resMissing = await POST(
            makeRequest({
                productId: "prod_123",
                orderVariantId: 999,
                country: "GB",
            }),
        );
        expect(resMissing.status).toBe(400);

        const resUnavailable = await POST(
            makeRequest({
                productId: "prod_123",
                orderVariantId: 222,
                country: "GB",
            }),
        );
        expect(resUnavailable.status).toBe(400);
    });

    it("returns 400 when product blueprint/provider does not match selected country", async () => {
        const res = await POST(
            makeRequest({
                productId: "prod_123",
                orderVariantId: 111,
                country: "US",
            }),
        );
        expect(res.status).toBe(400);
    });

    it("returns 422 when authoritative pricing is unprofitable", async () => {
        (calculateAuthoritativeVariantPrice as jest.Mock).mockRejectedValue(
            new PricingError("Variant price is not profitable"),
        );

        const res = await POST(
            makeRequest({
                productId: "prod_123",
                orderVariantId: 111,
                country: "GB",
            }),
        );
        expect(res.status).toBe(422);
        expect(createCheckoutSession).not.toHaveBeenCalled();
    });
});
