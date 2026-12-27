import { UK_VAT_MULTIPLIER } from "@/app/data/consts";
import { ProductVariant } from "@/interfaces/PrintifyTypes";
import { getGBPToUSDRate } from "@/lib/currency/getGBPToUSDRate";
import { isSellingPriceProfitable } from "@/lib/pricing/isSellingPriceProfitable";
import { getShippingCostInCents } from "@/lib/printify/shipping/getShippingCostsInCents";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";

const MARK_UP_IN_USD = 5;

export class PricingError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "PricingError";
    }
}

export function computeSellingPriceFromInputs({
    variantCostInCents,
    shippingCostInCents,
    gbpToUsdRate,
    country,
}: {
    variantCostInCents: number;
    shippingCostInCents: number;
    gbpToUsdRate: number;
    country: CountryCode;
}): number {
    const totalCostInCentsWithoutTax = variantCostInCents + shippingCostInCents;
    const totalCostInCentsWithVAT =
        totalCostInCentsWithoutTax * UK_VAT_MULTIPLIER;
    const totalCostInUsd = totalCostInCentsWithVAT / 100;
    const unroundedPriceInUsd = totalCostInUsd + MARK_UP_IN_USD;
    const unroundedLocal =
        country === "GB"
            ? unroundedPriceInUsd / gbpToUsdRate
            : unroundedPriceInUsd;
    return Math.ceil(unroundedLocal);
}

export async function calculateAuthoritativeVariantPrice({
    selectedVariant,
    blueprintId,
    printProviderId,
    country,
}: {
    selectedVariant: ProductVariant;
    blueprintId: number;
    printProviderId: number;
    country: CountryCode;
}): Promise<{
    amountInMajorUnits: number;
    amountInMinorUnits: number;
}> {
    const [shippingCostInCents, gbpToUsdRate] = await Promise.all([
        getShippingCostInCents({
            blueprint_id: blueprintId,
            print_provider_id: printProviderId,
            deliveryCountry: country,
            variantId: selectedVariant.id,
        }),
        getGBPToUSDRate(),
    ]);

    const amountInMajorUnits = computeSellingPriceFromInputs({
        variantCostInCents: selectedVariant.cost,
        shippingCostInCents,
        gbpToUsdRate,
        country,
    });

    const profitable = await isSellingPriceProfitable({
        selectedVariant,
        sellingPriceInLocalCurrency: amountInMajorUnits,
        blueprint_id: blueprintId,
        print_provider_id: printProviderId,
        country,
    });

    if (!profitable) {
        throw new PricingError("Variant price is not profitable");
    }

    return {
        amountInMajorUnits,
        amountInMinorUnits: amountInMajorUnits * 100,
    };
}
