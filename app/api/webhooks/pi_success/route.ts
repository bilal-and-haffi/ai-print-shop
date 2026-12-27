import { after, NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createPrintifyOrderForExistingProduct } from "@/lib/printify/service";
import { getTestOrderId } from "@/lib/printify/testOrder";
import { LineItemBase } from "@/interfaces/PrintifyTypes";
import { getCountry } from "@/lib/postcode/getCountry";
import { getOrderById, updateOrderStatus } from "@/db/order";
import { updatePrintifyProductAndVariantWithSellingPrice } from "@/lib/printify/product/updatePrintifyProductWithSellingPrice";
import { convertGBPToUSD } from "@/lib/currency/convertGBPToUSD";
import { stripeServerClient } from "@/lib/stripe/client";
import { envServer } from "@/lib/env/server";
import { sendOrderEmails } from "@/lib/email/sendOrderEmails";

// Leaves time to send the emails after answering Stripe.
export const maxDuration = 60;

const ALREADY_ORDERED_STATUSES = ["ordered", "shipped", "delivered"];

function parseEvent(rawBody: string, signature: string | null): Stripe.Event {
    const secret = envServer.STRIPE_WEBHOOK_SECRET;
    if (secret) {
        if (!signature) throw new Error("Missing stripe-signature header");
        return stripeServerClient.webhooks.constructEvent(
            rawBody,
            signature,
            secret,
        );
    }
    // Without a signing secret we still never trust the body: the
    // PaymentIntent is re-fetched from Stripe below before anything happens.
    console.warn(
        "STRIPE_WEBHOOK_SECRET is not set; relying on PaymentIntent re-fetch only",
    );
    return JSON.parse(rawBody) as Stripe.Event;
}

export async function POST(request: NextRequest) {
    const rawBody = await request.text();

    let event: Stripe.Event;
    try {
        event = parseEvent(rawBody, request.headers.get("stripe-signature"));
    } catch (error) {
        console.error({ msg: "Invalid Stripe webhook", error });
        return NextResponse.json({ error: "Invalid webhook" }, { status: 400 });
    }

    if (event.type !== "payment_intent.succeeded") {
        return NextResponse.json({ message: `Ignored ${event.type}` });
    }

    const eventObject = event.data.object as Stripe.PaymentIntent;

    let paymentIntent: Stripe.PaymentIntent;
    try {
        paymentIntent = await stripeServerClient.paymentIntents.retrieve(
            eventObject.id,
        );
    } catch (error) {
        console.error({ msg: "Unknown PaymentIntent", id: eventObject?.id });
        return NextResponse.json(
            { error: "Unknown PaymentIntent" },
            { status: 400 },
        );
    }

    if (paymentIntent.status !== "succeeded") {
        console.error({
            msg: "PaymentIntent not succeeded",
            id: paymentIntent.id,
            status: paymentIntent.status,
        });
        return NextResponse.json(
            { error: "PaymentIntent not succeeded" },
            { status: 400 },
        );
    }

    const {
        productId,
        orderVariantId: variantId,
        internalOrderId: internalOrderIdString,
    } = paymentIntent.metadata;
    const internalOrderId = Number(internalOrderIdString);
    const shipping = paymentIntent.shipping;

    if (!productId || !variantId || !internalOrderId || !shipping?.address) {
        console.error({
            msg: "PaymentIntent missing metadata or shipping",
            id: paymentIntent.id,
        });
        return NextResponse.json(
            { error: "Missing order data" },
            { status: 400 },
        );
    }

    const existingOrder = await getOrderById(internalOrderId);
    if (!existingOrder) {
        console.error({ msg: "Order not found", internalOrderId });
        return NextResponse.json({ error: "Order not found" }, { status: 400 });
    }
    if (
        existingOrder.printifyOrderId ||
        ALREADY_ORDERED_STATUSES.includes(existingOrder.status)
    ) {
        console.log({ msg: "Order already placed, skipping", internalOrderId });
        return NextResponse.json({ message: "already processed" });
    }

    try {
        const { amount_received, currency } = paymentIntent;
        const priceInCents =
            currency === "usd"
                ? amount_received
                : await convertGBPToUSD(amount_received);

        await updatePrintifyProductAndVariantWithSellingPrice({
            priceInCents,
            productId,
            variantId: Number(variantId),
        });

        await updateOrderStatus({
            internalOrderId,
            status: "payment_received",
        });

        if (!paymentIntent.livemode) {
            const printifyOrderId = getTestOrderId(internalOrderId);
            console.log({
                msg: "Paid with test money, not ordering from Printify",
                printifyOrderId,
            });
            await updateOrderStatus({
                internalOrderId,
                status: "ordered",
                printifyOrderId,
            });
            return NextResponse.json({ message: "test order" });
        }

        const line_items: LineItemBase[] = [
            {
                product_id: productId,
                variant_id: Number(variantId),
                quantity: 1, // make me dynamic
            },
        ];

        const shipping_method = 1; // make me dynamic
        const [firstName, ...lastNames] = (shipping.name ?? "").split(" ");

        const orderResponse = await createPrintifyOrderForExistingProduct(
            line_items,
            shipping_method,
            {
                first_name: firstName,
                last_name: lastNames.join(" "),
                email: paymentIntent.receipt_email ?? "",
                phone: shipping.phone ?? "",
                country: shipping.address.country ?? "",
                region:
                    shipping.address.state ||
                    (await getCountry(shipping.address.postal_code ?? "")),
                address1: shipping.address.line1 ?? "",
                address2: shipping.address.line2 ?? "",
                city: shipping.address.city ?? "",
                zip: shipping.address.postal_code ?? "",
            },
            `order-${internalOrderId}`,
        );

        await updateOrderStatus({
            internalOrderId,
            status: "ordered",
            printifyOrderId: orderResponse.id,
            stripeCustomerId:
                typeof paymentIntent.customer === "string"
                    ? paymentIntent.customer
                    : paymentIntent.customer?.id,
        });

        after(() =>
            sendOrderEmails({
                internalOrderId,
                printifyOrderId: orderResponse.id,
                stripeSessionId: existingOrder.stripeSessionId,
                receiptEmail: paymentIntent.receipt_email,
                firstName,
            }),
        );
    } catch (error) {
        console.error({ msg: "Failed to place order", internalOrderId, error });
        // 500 makes Stripe retry later.
        return NextResponse.json(
            { error: "Failed to place order" },
            { status: 500 },
        );
    }

    return NextResponse.json({ message: "success" });
}
