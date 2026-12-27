import { COUNTRIES_WE_SELL_IN } from "@/app/data/consts";
import { PageShell } from "@/components/PageShell";
import { CountryPicker } from "@/components/country/CountryPicker";
import { CountrySetter } from "@/components/country/CountrySetter";
import { ImageNotFound } from "@/components/product/ImageNotFound";
import { ProductDetails } from "@/components/product/ProductDetails";
import {
    getPromptFromImageIdOrRemovedBackgroundImageId,
    updateImageTableWithPrintifyImageId,
} from "@/db/image";
import { getExamplePrompt } from "@/lib/examples";
import { getGBPToUSDRate } from "@/lib/currency/getGBPToUSDRate";
import { computeSellingPriceFromInputs } from "@/lib/pricing/calculateVariantPrice";
import { fetchProductVariants } from "@/lib/printify/fetchProductVariants";
import { getOrCreatePrintifyProduct } from "@/lib/printify/product/getOrCreatePrintifyProduct";
import { getDefaultScale } from "@/lib/printify/defaultProductOptions";
import {
    DisplayName,
    getEnabledProductsForCountry,
} from "@/lib/printify/productsData";
import {
    getAvailablePositions,
    resolveValidPosition,
} from "@/lib/printify/selectVariants";
import { getShippingCostsInCents } from "@/lib/printify/shipping/getShippingCostsInCents";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";

export type Position = "front" | "back";

function parsePlacementNumber(
    raw: string | undefined,
    fallback: number,
): number {
    if (raw === undefined) return fallback;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return fallback;
    const clamped = Math.min(1, Math.max(0.1, parsed));
    return Math.round(clamped * 10) / 10;
}

export default async function ProductTypePage({
    params,
    searchParams,
}: {
    params: Promise<{ productType: string }>;
    searchParams: Promise<{
        imageId?: string | string[];
        country: CountryCode | "undefined";
        position?: Position;
        scale?: string;
        x?: string;
        y?: string;
    }>;
}) {
    const {
        imageId,
        country,
        position = "front",
        scale: rawScale,
        x: rawX,
        y: rawY,
    } = await searchParams;

    if (typeof imageId !== "string" || !imageId.trim()) {
        return (
            <PageShell>
                <ImageNotFound />
            </PageShell>
        );
    }

    if (country === "undefined") {
        return (
            <PageShell>
                <CountrySetter />
            </PageShell>
        );
    }

    if (COUNTRIES_WE_SELL_IN.indexOf(country) === -1) {
        return (
            <PageShell>
                <CountryPicker />
            </PageShell>
        );
    }

    const x = parsePlacementNumber(rawX, 0.5);
    const y = parsePlacementNumber(rawY, 0.5);

    const { productType } = await params;

    const products = getEnabledProductsForCountry(country);
    const displayName = decodeURIComponent(productType) as DisplayName;
    const productInfo = products.find((p) => p.displayName === displayName);

    if (!productInfo) {
        console.error({
            msg: "No product info",
            country,
            products,
            displayName,
        });
        throw new Error("No product info");
    }

    const prompt =
        getExamplePrompt(imageId) ??
        (await getPromptFromImageIdOrRemovedBackgroundImageId(imageId));

    if (!prompt) {
        console.warn({ msg: "Unknown image id on product page", imageId });
        return (
            <PageShell>
                <ImageNotFound country={country} />
            </PageShell>
        );
    }

    const [catalogVariants, shippingCosts, gbpToUsdRate] = await Promise.all([
        fetchProductVariants(
            productInfo.blueprintId,
            productInfo.printProviderId,
        ),
        getShippingCostsInCents({
            blueprint_id: productInfo.blueprintId,
            print_provider_id: productInfo.printProviderId,
            deliveryCountry: country,
        }),
        getGBPToUSDRate(),
    ]);

    const availablePositions = getAvailablePositions(catalogVariants);
    const resolvedPosition = resolveValidPosition(position, availablePositions);
    const defaultScale = getDefaultScale(
        displayName,
        catalogVariants,
        resolvedPosition,
    );
    const scale = parsePlacementNumber(rawScale, defaultScale);

    const product = await getOrCreatePrintifyProduct({
        printifyImageId: imageId,
        blueprintId: productInfo.blueprintId,
        printProviderId: productInfo.printProviderId,
        catalogVariants,
        prompt,
        position: resolvedPosition,
        scale,
        x,
        y,
    });

    const productVariantIds = new Set(
        product.variants
            .filter(
                (variant) =>
                    variant.is_available !== false &&
                    shippingCosts[variant.id] !== undefined,
            )
            .map((variant) => variant.id),
    );
    const activeVariants = catalogVariants.filter((variant) =>
        productVariantIds.has(variant.id),
    );

    const pricesByVariantId: Record<number, number> = {};
    for (const variant of product.variants) {
        const shippingCostInCents = shippingCosts[variant.id];
        if (shippingCostInCents === undefined) continue;
        pricesByVariantId[variant.id] = computeSellingPriceFromInputs({
            variantCostInCents: variant.cost,
            shippingCostInCents,
            gbpToUsdRate,
            country,
        });
    }

    await updateImageTableWithPrintifyImageId({
        printifyImageId: imageId,
        printifyProductId: product.id,
    });

    return (
        <ProductDetails
            key={product.id}
            retrievedProduct={product}
            variants={activeVariants}
            printifyImageId={imageId}
            pricesByVariantId={pricesByVariantId}
            availablePositions={availablePositions}
            initialPlacement={{
                position: resolvedPosition,
                scale,
                x,
                y,
            }}
            defaultScale={defaultScale}
            productType={displayName}
            prompt={prompt}
        />
    );
}
