import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { getOrderByStripeSessionId, type OrderRow } from "@/db/order";
import { getTrackingUrl } from "@/lib/printify/getTrackingUrl";

export const dynamic = "force-dynamic";

const ATTEMPTS = 10;

/** The payment webhook usually places the order a moment after Stripe redirects here. */
async function waitForPlacedOrder(
    sessionId: string,
): Promise<OrderRow | undefined> {
    let order = await getOrderByStripeSessionId(sessionId);
    for (
        let attempt = 1;
        order && !order.printifyOrderId && attempt < ATTEMPTS;
        attempt++
    ) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        order = await getOrderByStripeSessionId(sessionId);
    }
    return order;
}

/**
 * Looks orders up by Stripe's session id, which can't be guessed. Never accept
 * our own order number here: it counts up, so anyone could open other orders.
 */
export default async function Page({
    searchParams,
}: {
    searchParams: Promise<{ session_id?: string | string[] }>;
}) {
    const { session_id: sessionId } = await searchParams;
    const order =
        typeof sessionId === "string" && sessionId.startsWith("cs_")
            ? await waitForPlacedOrder(sessionId)
            : undefined;

    if (!order) {
        return (
            <Card className="w-full p-4 md:w-2/3">
                <CardHeader>
                    <CardTitle>We can&apos;t find that order</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>
                        The link may be incomplete. If you have paid, your
                        confirmation will arrive by email.
                    </p>
                </CardContent>
                <CardFooter>
                    <Button asChild className="w-full">
                        <Link href="/support">Contact us</Link>
                    </Button>
                </CardFooter>
            </Card>
        );
    }

    const isPaid = order.status !== "payment_pending";
    const trackingUrl = order.printifyOrderId
        ? await getTrackingUrl(order.printifyOrderId, 5)
        : undefined;

    return (
        <Card className="w-full p-4 md:w-2/3">
            <CardHeader>
                <CardTitle>
                    {isPaid
                        ? "Your order has been confirmed!"
                        : "We're confirming your payment"}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {isPaid ? (
                    <>
                        <p>We&apos;ll email your confirmation shortly.</p>
                        <p>Thank you for shopping with us.</p>
                    </>
                ) : (
                    <p>
                        This can take a few minutes. We&apos;ll email you as
                        soon as your order is confirmed.
                    </p>
                )}
            </CardContent>
            <CardFooter className="flex flex-col gap-4 md:flex-row md:justify-normal">
                {trackingUrl && (
                    <Button asChild className="w-full">
                        <Link href={trackingUrl}>Track order</Link>
                    </Button>
                )}
                <Button asChild variant="secondary" className="w-full">
                    <Link href="/">Continue shopping</Link>
                </Button>
                <Button asChild variant="secondary" className="w-full">
                    <Link href="/support">Contact us</Link>
                </Button>
            </CardFooter>
        </Card>
    );
}
