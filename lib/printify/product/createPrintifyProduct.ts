import {
    PrintifyProductRequest,
    RetrieveProductResponse,
} from "@/interfaces/PrintifyTypes";
import { Variant } from "@/interfaces/Printify/Variant";
import { printifyFetch, shopPath } from "../client";
import { getPromptFromImageIdOrRemovedBackgroundImageId } from "@/db/image";
import { fetchProductVariants } from "../fetchProductVariants";
import { selectProductVariants } from "../selectVariants";

export async function createPrintifyProduct({
    printifyImageId,
    printProviderId,
    blueprintId,
    catalogVariants,
    prompt,
    position = "front",
    scale,
    x,
    y,
}: {
    printifyImageId: string;
    printProviderId: number;
    blueprintId: number;
    catalogVariants?: Variant[];
    prompt?: string;
    position?: string;
    scale: number; // between 0 and 1
    x: number;
    y: number;
}): Promise<RetrieveProductResponse> {
    const variants =
        catalogVariants ??
        (await fetchProductVariants(blueprintId, printProviderId));
    const selectedVariants = selectProductVariants(variants);
    const variantIds = selectedVariants.map((variant) => variant.id);
    const resolvedPrompt =
        prompt ??
        (await getPromptFromImageIdOrRemovedBackgroundImageId(printifyImageId));

    const productRequest: PrintifyProductRequest = {
        blueprint_id: blueprintId,
        description: "",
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
        print_provider_id: printProviderId,
        title: resolvedPrompt,
        variants: variantIds.map((variantId) => ({
            id: variantId,
            price: 1, // Updated later in success webhook to the actual selling price
        })),
    };
    const productData = await printifyFetch<RetrieveProductResponse>(
        shopPath("/products.json"),
        {
            method: "POST",
            body: productRequest,
        },
    );
    console.log({ msg: "Created Printify product", id: productData.id });
    return productData;
}
