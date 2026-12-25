import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { addNewOrder, updateOrderSessionId } from "@/db/order";
import { envServer } from "@/lib/env/server";
import {
    calculateAuthoritativeVariantPrice,
    PricingError,
} from "@/lib/pricing/calculateVariantPrice";
import { PrintifyApiError } from "@/lib/printify/client";
import { getEnabledProductsForCountry } from "@/lib/printify/productsData";
import { retrieveAProduct } from "@/lib/printify/service";
import { verifyNotBot } from "@/lib/security/botId";
import {
    consumeRateLimit,
    getClientIp,
    hashClientIp,
} from "@/lib/security/rateLimit";
import { createCheckoutSession } from "@/lib/stripe/createCheckoutSession";

const checkoutRequestSchema = z.object({
    productId: z.string().trim().min(1).max(128),
    orderVariantId: z.coerce.number().int().positive(),
    country: z.enum(["GB", "US"]),
});

// Products created before Dec 2026 without a known prompt got this title in
// Printify. Never show it to a customer.
const LEGACY_PLACEHOLDER_TITLE = "XXPromptXX";

function getSafeCancelUrl(request: NextRequest, origin: string): string {
    const referer = request.headers.get("referer");
    if (!referer) return `${origin}/`;
    try {
        const parsed = new URL(referer);
        return parsed.origin === origin ? referer : `${origin}/`;
    } catch {
        return `${origin}/`;
    }
}

export async function POST(request: NextRequest) {
    const { allowed: isNotBot } = await verifyNotBot();
    if (!isNotBot) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    if (!envServer.CI) {
        const ipHash = hashClientIp(getClientIp(request));
        const rateLimit = await consumeRateLimit({
            bucketKey: `checkout:ip:${ipHash}`,
            limit: 20,
            windowMs: 60 * 60 * 1000,
        });
        if (!rateLimit.allowed) {
            return NextResponse.json(
                {
                    error: "Too many checkout attempts. Please try again shortly.",
                },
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

    const parsed = checkoutRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
        return NextResponse.json(
            {
                error:
                    parsed.error.issues[0]?.message ??
                    "Invalid checkout request",
            },
            { status: 400 },
        );
    }

    const { productId, orderVariantId, country } = parsed.data;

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
            msg: "Failed to retrieve product for checkout",
            error,
        });
        return NextResponse.json(
            { error: "Unable to verify product" },
            { status: 502 },
        );
    }

    const enabledProduct = getEnabledProductsForCountry(country).find(
        (item) =>
            item.blueprintId === product.blueprint_id &&
            item.printProviderId === product.print_provider_id,
    );
    if (!enabledProduct) {
        return NextResponse.json(
            { error: "Product is not available in this country" },
            { status: 400 },
        );
    }

    const selectedVariant = product.variants.find(
        (variant) => variant.id === orderVariantId,
    );
    if (!selectedVariant || !selectedVariant.is_available) {
        return NextResponse.json(
            { error: "Selected variant is unavailable" },
            { status: 400 },
        );
    }

    let amountInMinorUnits: number;
    try {
        const pricing = await calculateAuthoritativeVariantPrice({
            selectedVariant,
            blueprintId: product.blueprint_id,
            printProviderId: product.print_provider_id,
            country,
        });
        amountInMinorUnits = pricing.amountInMinorUnits;
    } catch (error) {
        if (error instanceof PricingError) {
            return NextResponse.json(
                { error: "This item is currently unavailable for purchase." },
                { status: 422 },
            );
        }
        console.error({ msg: "Authoritative pricing failed", error });
        return NextResponse.json(
            { error: "Unable to calculate price" },
            { status: 502 },
        );
    }

    const origin = request.nextUrl.origin;
    const cancelUrl = getSafeCancelUrl(request, origin);
    const orderTitle =
        product.title && product.title !== LEGACY_PLACEHOLDER_TITLE
            ? product.title
            : enabledProduct.displayName;
    const orderVariantLabel = selectedVariant.title;
    const productType = enabledProduct.displayName;
    const orderPreview =
        product.images.find((img) =>
            img.variant_ids.includes(selectedVariant.id),
        )?.src ??
        product.images[0]?.src ??
        "";

    const internalOrderId = await addNewOrder({
        printifyProductId: product.id,
        printifyVariantId: String(selectedVariant.id),
        quantity: 1,
    });

    const session = await createCheckoutSession({
        referer: cancelUrl,
        origin,
        totalStripePrice: amountInMinorUnits,
        totalShipping: 0,
        orderTitle,
        orderVariantLabel,
        orderPreview,
        productId: product.id,
        productType,
        orderVariantId: String(selectedVariant.id),
        internalOrderId,
        country,
    });

    await updateOrderSessionId(internalOrderId, session.id);

    return NextResponse.json({ message: "success", url: session!.url! });
}
