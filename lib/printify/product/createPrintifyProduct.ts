import { PrintifyProductRequest } from "@/interfaces/PrintifyTypes";
import { printifyFetch, shopPath } from "../client";
import { getPromptFromImageIdOrRemovedBackgroundImageId } from "@/db/image";
import { fetchProductVariants } from "../fetchProductVariants";

export async function createPrintifyProduct({
    printifyImageId,
    printProviderId,
    blueprintId,
    position = "front",
    scale,
    x,
    y,
}: {
    printifyImageId: string;
    printProviderId: number;
    blueprintId: number;
    position?: "front" | "back";
    scale: number; // between 0 and 1
    x: number;
    y: number;
}) {
    const variants = await fetchProductVariants(blueprintId, printProviderId);
    const variantIds = variants.map((variant) => variant.id);
    const variantIdsLength = variantIds.length;
    console.log({ variantIdsLength });
    const MAX_NUMBER_OF_VARIANTS = 100;
    const slicedVariantIds = variantIds.slice(0, MAX_NUMBER_OF_VARIANTS); // FIXME: I seem buggy
    const prompt =
        await getPromptFromImageIdOrRemovedBackgroundImageId(printifyImageId);

    const productRequest: PrintifyProductRequest = {
        blueprint_id: blueprintId,
        description: "",
        print_areas: [
            {
                variant_ids: slicedVariantIds,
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
        title: prompt,
        variants: slicedVariantIds.map((variantId) => ({
            id: variantId,
            price: 1, // Updated later in success webhook to the actual selling price which is dynamically
        })),
    };
    const productData = await printifyFetch<any>(shopPath("/products.json"), {
        method: "POST",
        body: productRequest,
    });
    console.log({ msg: "Created Printify product", id: productData.id });
    return productData;
}
