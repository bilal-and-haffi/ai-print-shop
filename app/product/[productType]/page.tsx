import { COUNTRIES_WE_SELL_IN } from "@/app/data/consts";
import { CountryPicker } from "@/components/country/CountryPicker";
import { CountrySetter } from "@/components/country/CountrySetter";
import { ProductDetails } from "@/components/product/ProductDetails";
import { ProductSwitcher } from "@/components/product/ProductSwitcher";
import {
    getPromptFromImageIdOrRemovedBackgroundImageId,
    updateImageTableWithPrintifyImageId,
} from "@/db/image";
import { getGBPToUSDRate } from "@/lib/currency/getGBPToUSDRate";
import { computeSellingPriceFromInputs } from "@/lib/pricing/calculateVariantPrice";
import { fetchProductVariants } from "@/lib/printify/fetchProductVariants";
import { createPrintifyProduct } from "@/lib/printify/product/createPrintifyProduct";
import {
    DisplayName,
    getEnabledProductsForCountry,
} from "@/lib/printify/productsData";
import { getShippingCostInCents } from "@/lib/printify/shipping/getShippingCostsInCents";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";

export type Position = "front" | "back";
export default async function ProductTypePage({
    params,
    searchParams,
}: {
    params: Promise<{ productType: string }>;
    searchParams: Promise<{
        imageId: string;
        country: CountryCode | "undefined";
        position?: Position;
        scale?: number;
        x?: number;
        y?: number;
    }>;
}) {
    const {
        imageId,
        country,
        position = "front",
        scale = 0.7,
        x = 0.5,
        y = 0.5,
    } = await searchParams;

    if (country === "undefined") {
        return <CountrySetter />;
    }

    if (COUNTRIES_WE_SELL_IN.indexOf(country) === -1) {
        return <CountryPicker />;
    }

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

    const [product, variants, prompt, shippingCostInCents, gbpToUsdRate] =
        await Promise.all([
            createPrintifyProduct({
                printifyImageId: imageId,
                printProviderId: productInfo.printProviderId,
                blueprintId: productInfo.blueprintId,
                position,
                scale,
                x,
                y,
            }),
            fetchProductVariants(
                productInfo.blueprintId,
                productInfo.printProviderId,
            ),
            getPromptFromImageIdOrRemovedBackgroundImageId(imageId),
            getShippingCostInCents({
                blueprint_id: productInfo.blueprintId,
                print_provider_id: productInfo.printProviderId,
                deliveryCountry: country,
            }),
            getGBPToUSDRate(),
        ]);
    console.log({ msg: "Fetched product", product });

    const pricesByVariantId: Record<number, number> = {};
    for (const variant of product.variants) {
        pricesByVariantId[variant.id] = computeSellingPriceFromInputs({
            variantCostInCents: variant.cost,
            shippingCostInCents,
            gbpToUsdRate,
            country,
        });
    }

    // Update imageTable with printify product id where imageId matches
    await updateImageTableWithPrintifyImageId({
        printifyImageId: imageId,
        printifyProductId: product.id,
    });

    return (
        <>
            <ProductSwitcher prompt={prompt} />
            <ProductDetails
                retrievedProduct={product}
                variants={variants}
                printifyImageId={imageId}
                pricesByVariantId={pricesByVariantId}
            />
        </>
    );
}
