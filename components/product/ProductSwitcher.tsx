"use client";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "../ui/select";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";
import {
    DisplayName,
    getEnabledProductsForCountry,
} from "@/lib/printify/productsData";
import { buildProductHref } from "@/lib/printify/defaultProductOptions";
import { RegenerateImageButton } from "@/components/RegenerateImageButton";

export const ProductSwitcher = ({ prompt }: { prompt: string }) => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const params = useParams();
    const productType = params["productType"];
    const countryCode = searchParams.get("country") as CountryCode;
    const imageId = searchParams.get("imageId");

    if (!imageId) {
        console.error("No imageId");
        throw new Error("No imageId");
    }

    if (!productType || typeof productType !== "string") {
        console.error("No Product Type");
        throw new Error("No product type");
    }
    const decodedProductType = decodeURIComponent(productType);

    const products = getEnabledProductsForCountry(countryCode);

    const onValueChange = (value: DisplayName) => {
        router.push(
            buildProductHref({
                productType: value,
                country: countryCode,
                imageId,
            }),
        );
    };

    return (
        <div
            id="links-to-products-container"
            className="flex w-full items-center justify-between space-x-4"
        >
            <Link
                href={`/create?country=${countryCode}&prompt=${encodeURIComponent(prompt)}`}
            >
                <Button data-testid="Go back" variant={"outline"}>
                    <ChevronLeft className="h-4 w-4" />
                </Button>
            </Link>
            <div id="product-links" className="flex">
                <Select
                    onValueChange={onValueChange}
                    value={decodedProductType}
                >
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder={productType} />
                    </SelectTrigger>
                    <SelectContent>
                        {products.map(({ displayName }) => {
                            return (
                                <SelectItem
                                    key={displayName}
                                    value={displayName}
                                >
                                    {displayName}
                                </SelectItem>
                            );
                        })}
                    </SelectContent>
                </Select>
            </div>
            <RegenerateImageButton prompt={prompt} country={countryCode} />
        </div>
    );
};
