import { Resend } from "resend";
import { orderConfirmationEmailHtml } from "./orderConfirmationEmailHtml";

const resend = new Resend(process.env.RESEND_API_KEY);

/** Throws when the email isn't accepted. */
export async function sendOrderConfirmationEmail({
    emailAddress,
    firstName,
    trackingUrl,
    internalOrderId,
}: {
    emailAddress: string;
    firstName: string;
    /** Missing when Printify hasn't made the tracking page yet. */
    trackingUrl?: string;
    internalOrderId: number;
}): Promise<string | undefined> {
    if (
        emailAddress === "do-not-send@ai-print-shop.com" ||
        emailAddress === "do-not-send-us@ai-print-shop.com"
    ) {
        console.log({ msg: "Not sending email", internalOrderId });
        return;
    }
    const { data, error } = await resend.emails.send(
        {
            from: "AI Print Shop <no-reply@ai-print-shop.com>",
            to: emailAddress,
            subject: "Order Confirmation",
            html: orderConfirmationEmailHtml({ firstName, trackingUrl }),
            text: "",
            replyTo: "customer-service@ai-print-shop.com",
        },
        // Stripe can deliver one payment twice.
        { idempotencyKey: `order-confirmation-${internalOrderId}` },
    );
    if (error || !data?.id) {
        throw new Error(
            `Resend rejected the confirmation: ${error?.name ?? "no id returned"}`,
        );
    }
    return data.id;
}
