import { envServer } from "../env/server";
import { printifyFetch, shopPath } from "./client";

export async function sendAnExistingOrderToProduction(orderId: string) {
    if (envServer.VERCEL_ENV !== "production") {
        console.log({
            msg: "Skipping sending order to production because this is a non prod environment.",
            orderId,
        });
        return;
    }
    try {
        await printifyFetch(
            shopPath(`/orders/${orderId}/send_to_production.json`),
            { method: "POST" },
        );
        console.log({ msg: "Order sent to production", orderId });
    } catch (error) {
        console.error({ msg: "Send to production failed", orderId, error });
    }
}
