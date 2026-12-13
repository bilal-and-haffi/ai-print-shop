import { printifyFetch, shopPath } from "../client";

export async function updatePrintifyProductAndVariantWithSellingPrice({
    priceInCents,
    productId,
    variantId,
}: {
    priceInCents: number;
    productId: string;
    variantId: number;
}) {
    console.log({
        msg: "updating printify product with selling price",
        priceInCents,
        productId,
        variantId,
    });
    await printifyFetch(shopPath(`/products/${productId}.json`), {
        method: "PUT",
        body: {
            variants: [{ id: variantId, price: Math.round(priceInCents) }],
        },
    });
}
