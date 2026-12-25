import { PrintifyOrderResponse } from "@/interfaces/PrintifyTypes";

const TEST_ORDER_PREFIX = "test-order-";

/**
 * An order paid with Stripe test money must never reach Printify, where the
 * shop's approval settings could print it and charge us. It gets this id.
 */
export const getTestOrderId = (internalOrderId: number) =>
    `${TEST_ORDER_PREFIX}${internalOrderId}`;

export const isTestOrderId = (printifyOrderId: string) =>
    printifyOrderId.startsWith(TEST_ORDER_PREFIX);

export function getTestOrderDetails(
    printifyOrderId: string,
): Pick<
    PrintifyOrderResponse,
    "id" | "status" | "address_to" | "printify_connect"
> {
    return {
        id: printifyOrderId,
        status: "test",
        address_to: {
            first_name: "Test",
            last_name: "Order",
            // sendOrderConfirmationEmail never sends to this address.
            email: "do-not-send@ai-print-shop.com",
            phone: "",
            region: "",
            address1: "",
            city: "",
            zip: "",
            country: "GB",
            company: "",
        },
        printify_connect: { id: printifyOrderId, url: "/support" },
    };
}
