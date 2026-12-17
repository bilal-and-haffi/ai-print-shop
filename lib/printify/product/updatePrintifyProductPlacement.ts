import { RetrieveProductResponse } from "@/interfaces/PrintifyTypes";
import { printifyFetch, shopPath } from "../client";
import { retrieveAProduct } from "../service";

export async function updatePrintifyProductPlacement({
    productId,
    printifyImageId,
    variantIds,
    position,
    scale,
    x,
    y,
}: {
    productId: string;
    printifyImageId: string;
    variantIds: number[];
    position: string;
    scale: number;
    x: number;
    y: number;
}): Promise<RetrieveProductResponse> {
    const updated = await printifyFetch<RetrieveProductResponse>(
        shopPath(`/products/${productId}.json`),
        {
            method: "PUT",
            body: {
                print_areas: [
                    {
                        variant_ids: variantIds,
                        placeholders: [
                            {
                                position,
                                images: [
                                    {
                                        id: printifyImageId,
                                        x,
                                        y,
                                        scale,
                                        angle: 0,
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
    );

    if (!updated?.images?.length) {
        return await retrieveAProduct(productId);
    }

    return updated;
}
