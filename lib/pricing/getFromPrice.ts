import { unstable_cache } from "next/cache";
import { getCachedPrintifyProduct } from "@/db/printifyProduct";
import { getGBPToUSDRate } from "@/lib/currency/getGBPToUSDRate";
import { PRODUCT_RANGE_IMAGE_ID } from "@/lib/examples";
import {
    DisplayName,
    getEnabledProductsForCountry,
} from "@/lib/printify/productsData";
import { retrieveAProduct } from "@/lib/printify/service";
import { getShippingCostsInCents } from "@/lib/printify/shipping/getShippingCostsInCents";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";
import { computeSellingPriceFromInputs } from "./calculateVariantPrice";

const SIX_HOURS = 60 * 60 * 6;

/**
 * Printify only tells us costs for products that exist, so this reads the ones
 * made from the home page's design. Throws when there is none yet, which keeps
 * a missing price out of the cache.
 */
export async function readFromPrice(
    productType: DisplayName,
    country: CountryCode,
): Promise<number> {
    const info = getEnabledProductsForCountry(country).find(
        ({ displayName }) => displayName === productType,
    );
    if (!info) throw new Error(`${productType} isn't sold in ${country}`);
    const row = await getCachedPrintifyProduct({
        printifyImageId: PRODUCT_RANGE_IMAGE_ID,
        blueprintId: info.blueprintId,
        printProviderId: info.printProviderId,
    });
    if (!row) throw new Error(`No ${productType} to read a price from yet`);

    const [product, shippingCosts, gbpToUsdRate] = await Promise.all([
        retrieveAProduct(row.printifyProductId),
        getShippingCostsInCents({
            blueprint_id: info.blueprintId,
            print_provider_id: info.printProviderId,
            deliveryCountry: country,
        }),
        getGBPToUSDRate(),
    ]);
    const prices = product.variants.flatMap((variant) => {
        const shippingCostInCents = shippingCosts[variant.id];
        if (variant.is_available === false || shippingCostInCents === undefined)
            return [];
        return computeSellingPriceFromInputs({
            variantCostInCents: variant.cost,
            shippingCostInCents,
            gbpToUsdRate,
            country,
        });
    });
    if (prices.length === 0) throw new Error(`${productType} is out of stock`);
    return Math.min(...prices);
}

const cachedFromPrice = unstable_cache(readFromPrice, ["from-price-by-size"], {
    revalidate: SIX_HOURS,
});

/** The cheapest version's price, or undefined: the page works without it. */
export async function getFromPrice({
    productType,
    country,
}: {
    productType: DisplayName;
    country: CountryCode;
}): Promise<number | undefined> {
    try {
        return await cachedFromPrice(productType, country);
    } catch (error) {
        console.warn({ msg: "No from price", productType, country, error });
        return undefined;
    }
}
