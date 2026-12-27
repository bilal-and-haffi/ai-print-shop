jest.mock("@/lib/env/server", () => ({
    envServer: { FEEDBACK_EMAIL_TO: "owner@example.com" },
}));
jest.mock("@/lib/stripe/client", () => ({
    stripeServerClient: { checkout: { sessions: { retrieve: jest.fn() } } },
}));
jest.mock("@/lib/printify/getTrackingUrl", () => ({
    getTrackingUrl: jest.fn(),
}));
jest.mock("@/db/order", () => ({ addEmailIdToOrderTable: jest.fn() }));
jest.mock("./sendEmail", () => ({ sendEmail: jest.fn() }));
jest.mock("./sendOrderConfirmationEmail", () => ({
    sendOrderConfirmationEmail: jest.fn(),
}));

import { addEmailIdToOrderTable } from "@/db/order";
import { stripeServerClient } from "@/lib/stripe/client";
import { sendEmail } from "./sendEmail";
import { sendOrderConfirmationEmail } from "./sendOrderConfirmationEmail";
import { sendOrderEmails } from "./sendOrderEmails";

const confirm = sendOrderConfirmationEmail as jest.Mock;
const retrieve = stripeServerClient.checkout.sessions.retrieve as jest.Mock;
const order = {
    internalOrderId: 99,
    printifyOrderId: "real_order",
    stripeSessionId: "cs_live_1",
    receiptEmail: null,
    firstName: "Ada",
};

describe("sendOrderEmails", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, "error").mockImplementation(() => undefined);
        confirm.mockResolvedValue("email_1");
        retrieve.mockResolvedValue({
            customer_details: { email: "ada@example.com" },
        });
    });

    it("uses the checkout email when the payment has none", async () => {
        await sendOrderEmails(order);

        expect(confirm).toHaveBeenCalledWith(
            expect.objectContaining({ emailAddress: "ada@example.com" }),
        );
        expect(addEmailIdToOrderTable).toHaveBeenCalledWith({
            internalOrderId: 99,
            emailId: "email_1",
        });
    });

    it("still tells us about the order when the customer email fails", async () => {
        confirm.mockRejectedValue(new Error("Resend is down"));

        await expect(sendOrderEmails(order)).resolves.toBeUndefined();
        expect(sendEmail).toHaveBeenCalledTimes(2);
    });
});
