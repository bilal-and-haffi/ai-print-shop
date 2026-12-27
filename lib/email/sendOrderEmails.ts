import { addEmailIdToOrderTable } from "@/db/order";
import { envServer } from "@/lib/env/server";
import { getTrackingUrl } from "@/lib/printify/getTrackingUrl";
import { stripeServerClient } from "@/lib/stripe/client";
import { sendEmail } from "./sendEmail";
import { sendOrderConfirmationEmail } from "./sendOrderConfirmationEmail";

/**
 * Emails the customer and us about a paid order. Runs from the payment
 * webhook, so it doesn't depend on the customer's browser. Never throws: the
 * order is already placed.
 */
export async function sendOrderEmails({
    internalOrderId,
    printifyOrderId,
    stripeSessionId,
    receiptEmail,
    firstName,
}: {
    internalOrderId: number;
    printifyOrderId: string;
    stripeSessionId: string | null;
    receiptEmail: string | null;
    firstName: string;
}) {
    const ourAddresses = new Set([
        "bilal@ai-print-shop.com",
        envServer.FEEDBACK_EMAIL_TO,
    ]);
    const results = await Promise.allSettled([
        emailCustomer(),
        ...Array.from(ourAddresses).map((emailAddress) =>
            sendEmail({
                emailAddress,
                subject: "We have an order to handle",
                body: `We have an order to handle: Printify Order Id: ${printifyOrderId}`,
            }),
        ),
    ]);
    for (const result of results) {
        if (result.status === "rejected") {
            console.error({
                msg: "Order email failed",
                internalOrderId,
                error: result.reason,
            });
        }
    }

    async function emailCustomer() {
        const emailAddress = receiptEmail || (await getCheckoutEmail());
        if (!emailAddress) throw new Error("No customer email");
        const emailId = await sendOrderConfirmationEmail({
            emailAddress,
            firstName,
            trackingUrl: await getTrackingUrl(printifyOrderId, 20),
            internalOrderId,
        });
        if (emailId) await addEmailIdToOrderTable({ internalOrderId, emailId });
    }

    /** Checkout keeps the address on its session, not always on the payment. */
    async function getCheckoutEmail() {
        if (!stripeSessionId) return undefined;
        const session =
            await stripeServerClient.checkout.sessions.retrieve(
                stripeSessionId,
            );
        return session.customer_details?.email;
    }
}
