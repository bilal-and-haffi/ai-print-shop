"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { buildProductHref } from "@/lib/printify/defaultProductOptions";
import {
    DisplayName,
    getEnabledProductsForCountry,
} from "@/lib/printify/productsData";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";

/** The product's name, which opens the list of other products. */
export function ProductSwitcher({
    productType,
    imageId,
}: {
    productType: DisplayName;
    imageId: string;
}) {
    const router = useRouter();
    const country = useSearchParams().get("country") as CountryCode;

    return (
        <Select
            value={productType}
            onValueChange={(value: DisplayName) =>
                router.push(
                    buildProductHref({ productType: value, country, imageId }),
                )
            }
        >
            <SelectTrigger
                aria-label="Change product"
                className="-ml-2 -mt-2 h-11 w-auto gap-1.5 border-0 bg-transparent px-2 text-2xl font-semibold tracking-[-0.03em]"
            >
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {getEnabledProductsForCountry(country).map(
                    ({ displayName }) => (
                        <SelectItem
                            key={displayName}
                            value={displayName}
                            className="py-3"
                        >
                            {displayName}
                        </SelectItem>
                    ),
                )}
            </SelectContent>
        </Select>
    );
}
