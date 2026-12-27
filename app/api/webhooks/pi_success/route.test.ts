jest.mock("next/server", () => ({
    ...jest.requireActual("next/server"),
    after: (task: () => unknown) => task(),
}));
jest.mock("@/lib/email/sendOrderEmails", () => ({
    sendOrderEmails: jest.fn(),
}));
jest.mock("@/lib/env/server", () => ({ envServer: {} }));
jest.mock("@/lib/stripe/client", () => ({
    stripeServerClient: { paymentIntents: { retrieve: jest.fn() } },
}));
jest.mock("@/lib/printify/service", () => ({
    createPrintifyOrderForExistingProduct: jest.fn(),
}));
jest.mock(
    "@/lib/printify/product/updatePrintifyProductWithSellingPrice",
    () => ({ updatePrintifyProductAndVariantWithSellingPrice: jest.fn() }),
);
jest.mock("@/lib/currency/convertGBPToUSD", () => ({
    convertGBPToUSD: jest.fn().mockResolvedValue(2800),
}));
jest.mock("@/lib/postcode/getCountry", () => ({ getCountry: jest.fn() }));
jest.mock("@/db/order", () => ({
    getOrderById: jest.fn(),
    updateOrderStatus: jest.fn(),
}));

import { NextRequest } from "next/server";
import { getOrderById, updateOrderStatus } from "@/db/order";
import { sendOrderEmails } from "@/lib/email/sendOrderEmails";
import { createPrintifyOrderForExistingProduct } from "@/lib/printify/service";
import { stripeServerClient } from "@/lib/stripe/client";
import { POST } from "./route";

const createOrder = createPrintifyOrderForExistingProduct as jest.Mock;

function pay(livemode: boolean) {
    (stripeServerClient.paymentIntents.retrieve as jest.Mock).mockResolvedValue(
        {
            id: "pi_1",
            status: "succeeded",
            livemode,
            amount_received: 2200,
            currency: "gbp",
            metadata: {
                productId: "prod_1",
                orderVariantId: "111",
                internalOrderId: "99",
            },
            shipping: {
                name: "Ada Smith",
                address: {
                    country: "GB",
                    state: "England",
                    line1: "1 High Street",
                    city: "Boston",
                    postal_code: "PE21 6NH",
                },
            },
        },
    );
    return POST(
        new NextRequest("https://example.com/api/webhooks/pi_success", {
            method: "POST",
            // The body claims live money; only Stripe's own answer counts.
            body: JSON.stringify({
                type: "payment_intent.succeeded",
                data: { object: { id: "pi_1", livemode: true } },
            }),
        }),
    );
}

describe("payment webhook", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, "log").mockImplementation(() => undefined);
        jest.spyOn(console, "warn").mockImplementation(() => undefined);
        (getOrderById as jest.Mock).mockResolvedValue({
            id: 99,
            status: "payment_pending",
        });
        createOrder.mockResolvedValue({ id: "real_order" });
    });

    it("never orders from Printify when paid with test money", async () => {
        const res = await pay(false);

        expect(res.status).toBe(200);
        expect(createOrder).not.toHaveBeenCalled();
        expect(sendOrderEmails).not.toHaveBeenCalled();
        expect(updateOrderStatus).toHaveBeenLastCalledWith(
            expect.objectContaining({
                status: "ordered",
                printifyOrderId: "test-order-99",
            }),
        );
    });

    it("orders from Printify when paid with real money", async () => {
        const res = await pay(true);

        expect(res.status).toBe(200);
        expect(createOrder).toHaveBeenCalledTimes(1);
        expect(updateOrderStatus).toHaveBeenLastCalledWith(
            expect.objectContaining({ printifyOrderId: "real_order" }),
        );
        expect(sendOrderEmails).toHaveBeenCalledWith(
            expect.objectContaining({
                internalOrderId: 99,
                printifyOrderId: "real_order",
                firstName: "Ada",
            }),
        );
    });

    it("sends nothing when Stripe repeats an order we already placed", async () => {
        (getOrderById as jest.Mock).mockResolvedValue({
            id: 99,
            status: "ordered",
            printifyOrderId: "real_order",
        });
        await pay(true);

        expect(createOrder).not.toHaveBeenCalled();
        expect(sendOrderEmails).not.toHaveBeenCalled();
    });
});
