import { getOrderDetails } from "./service";

/** Printify adds the tracking page shortly after an order is placed. */
export async function getTrackingUrl(
    printifyOrderId: string,
    attempts: number,
): Promise<string | undefined> {
    for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
            const order = await getOrderDetails(printifyOrderId);
            if (order.printify_connect?.url) return order.printify_connect.url;
        } catch (error) {
            console.error({ msg: "Failed to read tracking link", error });
        }
        if (attempt < attempts) {
            await new Promise((resolve) => setTimeout(resolve, 1000));
        }
    }
    return undefined;
}
