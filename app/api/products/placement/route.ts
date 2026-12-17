import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
    getCachedPrintifyProduct,
    upsertCachedPrintifyProduct,
} from "@/db/printifyProduct";
import { envServer } from "@/lib/env/server";
import { PrintifyApiError } from "@/lib/printify/client";
import { fetchProductVariants } from "@/lib/printify/fetchProductVariants";
import { updatePrintifyProductPlacement } from "@/lib/printify/product/updatePrintifyProductPlacement";
import { getEnabledProductsForCountry } from "@/lib/printify/productsData";
import { getAvailablePositions } from "@/lib/printify/selectVariants";
import { retrieveAProduct } from "@/lib/printify/service";
import { verifyNotBot } from "@/lib/security/botId";
import {
    consumeRateLimit,
    getClientIp,
    hashClientIp,
} from "@/lib/security/rateLimit";

const updatePlacementSchema = z.object({
    productId: z.string().trim().min(1).max(128),
    imageId: z.string().trim().min(1).max(128),
    country: z.enum(["GB", "US"]),
    productType: z.string().trim().min(1).max(64),
    position: z.enum(["front", "back"]),
    scale: z.number().min(0.1).max(1),
    x: z.number().min(0.1).max(1),
    y: z.number().min(0.1).max(1),
});

export async function PUT(request: NextRequest) {
    const { allowed: isNotBot } = await verifyNotBot();
    if (!isNotBot) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    if (!envServer.CI) {
        const ipHash = hashClientIp(getClientIp(request));
        const rateLimit = await consumeRateLimit({
            bucketKey: `placement:ip:${ipHash}`,
            limit: 30,
            windowMs: 60 * 60 * 1000,
        });
        if (!rateLimit.allowed) {
            return NextResponse.json(
                { error: "Too many updates. Please try again shortly." },
                { status: 429 },
            );
        }
    }

    let rawBody: unknown;
    try {
        rawBody = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const parsed = updatePlacementSchema.safeParse(rawBody);
    if (!parsed.success) {
        return NextResponse.json(
            {
                error:
                    parsed.error.issues[0]?.message ??
                    "Invalid placement payload",
            },
            { status: 400 },
        );
    }

    const { productId, imageId, country, productType, position, scale, x, y } =
        parsed.data;

    const enabledProduct = getEnabledProductsForCountry(country).find(
        (item) => item.displayName === productType,
    );
    if (!enabledProduct) {
        return NextResponse.json(
            { error: "Product is not available in this country" },
            { status: 400 },
        );
    }

    const cached = await getCachedPrintifyProduct({
        printifyImageId: imageId,
        blueprintId: enabledProduct.blueprintId,
        printProviderId: enabledProduct.printProviderId,
    });
    if (cached && cached.printifyProductId !== productId) {
        return NextResponse.json(
            { error: "Product does not match cached design" },
            { status: 403 },
        );
    }

    let product;
    try {
        product = await retrieveAProduct(productId);
    } catch (error) {
        if (error instanceof PrintifyApiError && error.status === 404) {
            return NextResponse.json(
                { error: "Product not found" },
                { status: 404 },
            );
        }
        console.error({
            msg: "Failed to retrieve product for placement",
            error,
        });
        return NextResponse.json(
            { error: "Unable to verify product" },
            { status: 502 },
        );
    }

    if (
        product.blueprint_id !== enabledProduct.blueprintId ||
        product.print_provider_id !== enabledProduct.printProviderId
    ) {
        return NextResponse.json(
            { error: "Product configuration mismatch" },
            { status: 403 },
        );
    }

    const referencesImage = product.print_areas?.some((area) =>
        area.placeholders?.some((placeholder) =>
            placeholder.images?.some((img) => img.id === imageId),
        ),
    );
    if (!referencesImage) {
        return NextResponse.json(
            { error: "Image does not belong to this product" },
            { status: 403 },
        );
    }

    const catalogVariants = await fetchProductVariants(
        enabledProduct.blueprintId,
        enabledProduct.printProviderId,
    );
    const availablePositions = getAvailablePositions(catalogVariants);
    if (!availablePositions.includes(position)) {
        return NextResponse.json(
            {
                error: `Placement position "${position}" is not supported for this product`,
            },
            { status: 400 },
        );
    }

    const updated = await updatePrintifyProductPlacement({
        productId,
        printifyImageId: imageId,
        variantIds: product.variants.map((variant) => variant.id),
        position,
        scale,
        x,
        y,
    });

    await upsertCachedPrintifyProduct({
        printifyImageId: imageId,
        blueprintId: enabledProduct.blueprintId,
        printProviderId: enabledProduct.printProviderId,
        printifyProductId: productId,
        position,
        scale,
        x,
        y,
    });

    return NextResponse.json({
        images: updated.images,
        placement: { position, scale, x, y },
    });
}
