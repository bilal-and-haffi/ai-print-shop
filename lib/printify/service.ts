import { v4 as uuidv4 } from "uuid";
import {
    AddressTo,
    EssentialProductDetails,
    LineItemBase,
    PrintifyOrderExistingProductRequest,
    PrintifyOrderResponse,
    RetrieveProductResponse,
} from "@/interfaces/PrintifyTypes";
import { printifyFetch, shopPath } from "./client";
import { getTestOrderDetails, isTestOrderId } from "./testOrder";
import { Variant } from "@/interfaces/Printify/Variant";

export async function createPrintifyOrderForExistingProduct(
    line_items: LineItemBase[],
    shipping_method: number,
    address_to: AddressTo,
    external_id: string = uuidv4(),
) {
    const body: PrintifyOrderExistingProductRequest = {
        external_id,
        line_items,
        shipping_method,
        send_shipping_notification: true,
        address_to,
    };

    const orderResponse = await printifyFetch<PrintifyOrderResponse>(
        shopPath("/orders.json"),
        { method: "POST", body },
    );

    console.log({ orderId: orderResponse.id });
    return orderResponse;
}

export async function retrieveAProduct(product_id: string) {
    return printifyFetch<RetrieveProductResponse>(
        shopPath(`/products/${product_id}.json`),
    );
}

export async function getOrderDetails(orderId: string) {
    if (isTestOrderId(orderId)) {
        return getTestOrderDetails(orderId) as PrintifyOrderResponse;
    }
    return printifyFetch<PrintifyOrderResponse>(
        shopPath(`/orders/${orderId}.json`),
    );
}

export async function publishPrintifyProduct(product_id: string) {
    await printifyFetch(shopPath(`/products/${product_id}/publish.json`), {
        method: "POST",
        body: {
            title: true,
            description: true,
            images: true,
            variants: true,
            tags: true,
            keyFeatures: true,
            shipping_template: true,
        },
    });
}

export function mapProductDetails(variant: Variant): EssentialProductDetails {
    return {
        id: variant.id,
        color: variant.options.color,
        size: variant.options.size,
    };
}
