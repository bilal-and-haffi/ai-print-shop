import { Variant } from "@/interfaces/Printify/Variant";
import { printifyFetch } from "./client";

export async function fetchProductVariants(
    blueprintId: number,
    printProviderId: number,
): Promise<Variant[]> {
    console.log({
        msg: "Fetching product variants",
        blueprintId,
        printProviderId,
    });
    const { variants } = await printifyFetch<{ variants: Variant[] }>(
        `/v1/catalog/blueprints/${blueprintId}/print_providers/${printProviderId}/variants.json`,
        { revalidate: 60 * 60 * 6 },
    );
    if (!Array.isArray(variants)) {
        throw new Error(
            `Printify returned no variants for blueprint ${blueprintId} / provider ${printProviderId}`,
        );
    }
    return variants;
}
