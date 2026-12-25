import { and, eq } from "drizzle-orm";
import { client, dbClient } from "@/db/client";
import { printifyProductsTable } from "@/db/schema";
import { envServer } from "@/lib/env/server";

/**
 * Previews, CI and production share this table but use different Printify
 * shops, and a product only exists in the shop that made it. Everything except
 * production stores its rows under a shop prefix so they never mix.
 */
export function getCacheKey(printifyImageId: string): string {
    return envServer.VERCEL_ENV === "production"
        ? printifyImageId
        : `shop-${envServer.SHOP_ID}:${printifyImageId}`;
}

export type PrintifyProductCacheRow = typeof printifyProductsTable.$inferSelect;

const CREATE_PRINTIFY_PRODUCTS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS printify_products (
    id SERIAL PRIMARY KEY,
    printify_image_id TEXT NOT NULL,
    blueprint_id INTEGER NOT NULL,
    print_provider_id INTEGER NOT NULL,
    printify_product_id TEXT NOT NULL,
    position TEXT NOT NULL DEFAULT 'front',
    scale DOUBLE PRECISION NOT NULL DEFAULT 0.7,
    x DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    y DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`;

const CREATE_PRINTIFY_PRODUCTS_INDEX_SQL = `
CREATE UNIQUE INDEX IF NOT EXISTS printify_products_image_blueprint_provider_idx
ON printify_products (printify_image_id, blueprint_id, print_provider_id)`;

let ensureTablePromise: Promise<void> | null = null;

async function ensurePrintifyProductsTable(): Promise<void> {
    if (!ensureTablePromise) {
        ensureTablePromise = (async () => {
            await client.unsafe(CREATE_PRINTIFY_PRODUCTS_TABLE_SQL);
            await client.unsafe(CREATE_PRINTIFY_PRODUCTS_INDEX_SQL);
        })().catch((error) => {
            ensureTablePromise = null;
            throw error;
        });
    }
    await ensureTablePromise;
}

export async function getCachedPrintifyProduct({
    printifyImageId,
    blueprintId,
    printProviderId,
}: {
    printifyImageId: string;
    blueprintId: number;
    printProviderId: number;
}): Promise<PrintifyProductCacheRow | undefined> {
    await ensurePrintifyProductsTable();
    const rows = await dbClient
        .select()
        .from(printifyProductsTable)
        .where(
            and(
                eq(
                    printifyProductsTable.printifyImageId,
                    getCacheKey(printifyImageId),
                ),
                eq(printifyProductsTable.blueprintId, blueprintId),
                eq(printifyProductsTable.printProviderId, printProviderId),
            ),
        )
        .limit(1);
    return rows[0];
}

export async function upsertCachedPrintifyProduct({
    printifyImageId,
    blueprintId,
    printProviderId,
    printifyProductId,
    position,
    scale,
    x,
    y,
}: {
    printifyImageId: string;
    blueprintId: number;
    printProviderId: number;
    printifyProductId: string;
    position: string;
    scale: number;
    x: number;
    y: number;
}): Promise<void> {
    await ensurePrintifyProductsTable();
    await dbClient
        .insert(printifyProductsTable)
        .values({
            printifyImageId: getCacheKey(printifyImageId),
            blueprintId,
            printProviderId,
            printifyProductId,
            position,
            scale,
            x,
            y,
            updatedAt: new Date(),
        })
        .onConflictDoUpdate({
            target: [
                printifyProductsTable.printifyImageId,
                printifyProductsTable.blueprintId,
                printifyProductsTable.printProviderId,
            ],
            set: {
                printifyProductId,
                position,
                scale,
                x,
                y,
                updatedAt: new Date(),
            },
        });
}

export async function deleteCachedPrintifyProduct({
    printifyImageId,
    blueprintId,
    printProviderId,
}: {
    printifyImageId: string;
    blueprintId: number;
    printProviderId: number;
}): Promise<void> {
    await ensurePrintifyProductsTable();
    await dbClient
        .delete(printifyProductsTable)
        .where(
            and(
                eq(
                    printifyProductsTable.printifyImageId,
                    getCacheKey(printifyImageId),
                ),
                eq(printifyProductsTable.blueprintId, blueprintId),
                eq(printifyProductsTable.printProviderId, printProviderId),
            ),
        );
}
