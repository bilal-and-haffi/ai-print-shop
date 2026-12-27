jest.mock("@/db/order", () => ({ getOrderByStripeSessionId: jest.fn() }));
jest.mock("@/lib/printify/getTrackingUrl", () => ({
    getTrackingUrl: jest.fn().mockResolvedValue("https://example.com/track"),
}));

import { renderToStaticMarkup } from "react-dom/server";
import { getOrderByStripeSessionId } from "@/db/order";
import Page from "./page";

const findOrder = getOrderByStripeSessionId as jest.Mock;
const open = async (query: Record<string, string>) =>
    renderToStaticMarkup(await Page({ searchParams: Promise.resolve(query) }));

describe("payment success page", () => {
    beforeEach(() => findOrder.mockReset());

    it("shows nothing for a guessed order number", async () => {
        const html = await open({ orderId: "1" });

        expect(findOrder).not.toHaveBeenCalled();
        expect(html).toContain("find that order");
        expect(html).not.toContain("Track order");
    });

    it("shows the order that belongs to the Stripe session", async () => {
        findOrder.mockResolvedValue({
            status: "ordered",
            printifyOrderId: "order_1",
        });
        const html = await open({ session_id: "cs_test_1" });

        expect(findOrder).toHaveBeenCalledWith("cs_test_1");
        expect(html).toContain('href="https://example.com/track"');
    });
});
