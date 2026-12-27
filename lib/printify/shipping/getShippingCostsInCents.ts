import { CountryCode } from "@/lib/stripe/createCheckoutSession";
import { printifyFetch } from "../client";

interface ShippingRate {
    attributes: {
        variantId: number;
        country: { code: string };
        shippingCost: { firstItem: { amount: number; currency: string } };
    };
}

export type ShippingCosts = Record<number, number | undefined>;

/**
 * What Printify charges to deliver one item, by variant id: big sizes cost far
 * more than small ones. Always the "standard" rate, because that is how the
 * Stripe webhook orders (`shipping_method: 1`). A variant that can't be sent
 * to the country has no entry.
 */
export async function getShippingCostsInCents({
    blueprint_id,
    print_provider_id,
    deliveryCountry,
}: {
    blueprint_id: number;
    print_provider_id: number;
    deliveryCountry: CountryCode;
}): Promise<ShippingCosts> {
    const { data } = await printifyFetch<{ data: ShippingRate[] }>(
        `/v2/catalog/blueprints/${blueprint_id}/print_providers/${print_provider_id}/shipping/standard.json`,
        { revalidate: 60 * 60 * 6 },
    );

    const costs: ShippingCosts = {};
    for (const { attributes } of data) {
        if (attributes.country.code !== deliveryCountry) continue;
        const { amount, currency } = attributes.shippingCost.firstItem;
        if (currency !== "USD") {
            throw new Error(
                `Expected Printify delivery costs in USD, got ${currency}`,
            );
        }
        costs[attributes.variantId] = amount;
    }
    if (Object.keys(costs).length === 0) {
        throw new Error(
            `No delivery to ${deliveryCountry} for blueprint ${blueprint_id} / provider ${print_provider_id}`,
        );
    }
    return costs;
}

/** The cost for one variant. Throws when it can't be sent there. */
export async function getShippingCostInCents({
    variantId,
    ...product
}: Parameters<typeof getShippingCostsInCents>[0] & {
    variantId: number;
}): Promise<number> {
    const cost = (await getShippingCostsInCents(product))[variantId];
    if (cost === undefined) {
        throw new Error(
            `Variant ${variantId} can't be delivered to ${product.deliveryCountry}`,
        );
    }
    return cost;
}
