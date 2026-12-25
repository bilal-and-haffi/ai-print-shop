import {
    deleteCachedPrintifyProduct,
    getCachedPrintifyProduct,
    upsertCachedPrintifyProduct,
} from "@/db/printifyProduct";
import { RetrieveProductResponse } from "@/interfaces/PrintifyTypes";
import { Variant } from "@/interfaces/Printify/Variant";
import { isMissingProductError } from "../client";
import { getAvailablePositions, resolveValidPosition } from "../selectVariants";
import { retrieveAProduct } from "../service";
import { createPrintifyProduct } from "./createPrintifyProduct";
import { updatePrintifyProductPlacement } from "./updatePrintifyProductPlacement";

export interface Placement {
    position: string;
    scale: number;
    x: number;
    y: number;
}

const PLACEMENT_EPSILON = 0.001;

export function placementsEqual(a: Placement, b: Placement): boolean {
    return (
        a.position === b.position &&
        Math.abs(a.scale - b.scale) < PLACEMENT_EPSILON &&
        Math.abs(a.x - b.x) < PLACEMENT_EPSILON &&
        Math.abs(a.y - b.y) < PLACEMENT_EPSILON
    );
}

export async function getOrCreatePrintifyProduct({
    printifyImageId,
    blueprintId,
    printProviderId,
    catalogVariants,
    prompt,
    position,
    scale,
    x,
    y,
}: {
    printifyImageId: string;
    blueprintId: number;
    printProviderId: number;
    catalogVariants: Variant[];
    prompt: string;
    position?: string;
    scale: number;
    x: number;
    y: number;
}): Promise<RetrieveProductResponse> {
    const availablePositions = getAvailablePositions(catalogVariants);
    const resolvedPosition = resolveValidPosition(position, availablePositions);
    const targetPlacement: Placement = {
        position: resolvedPosition,
        scale,
        x,
        y,
    };

    const cached = await getCachedPrintifyProduct({
        printifyImageId,
        blueprintId,
        printProviderId,
    });

    if (cached) {
        try {
            if (placementsEqual(cached, targetPlacement)) {
                return await retrieveAProduct(cached.printifyProductId);
            }

            // Printify adds variants we didn't ask for, and rejects an update
            // that leaves any of the product's variants out.
            const product = await retrieveAProduct(cached.printifyProductId);
            const variantIds = product.variants.map((v) => v.id);
            const updated = await updatePrintifyProductPlacement({
                productId: cached.printifyProductId,
                printifyImageId,
                variantIds,
                position: resolvedPosition,
                scale,
                x,
                y,
            });
            await upsertCachedPrintifyProduct({
                printifyImageId,
                blueprintId,
                printProviderId,
                printifyProductId: updated.id,
                position: resolvedPosition,
                scale,
                x,
                y,
            });
            return updated;
        } catch (error) {
            if (isMissingProductError(error)) {
                console.warn({
                    msg: "Cached Printify product missing, recreating",
                    printifyProductId: cached.printifyProductId,
                });
                await deleteCachedPrintifyProduct({
                    printifyImageId,
                    blueprintId,
                    printProviderId,
                });
            } else {
                throw error;
            }
        }
    }

    const created = await createPrintifyProduct({
        printifyImageId,
        printProviderId,
        blueprintId,
        catalogVariants,
        prompt,
        position: resolvedPosition,
        scale,
        x,
        y,
    });

    await upsertCachedPrintifyProduct({
        printifyImageId,
        blueprintId,
        printProviderId,
        printifyProductId: created.id,
        position: resolvedPosition,
        scale,
        x,
        y,
    });

    return created;
}
