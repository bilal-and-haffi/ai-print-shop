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
        const nextSearchParams = new URLSearchParams();
        nextSearchParams.append("country", countryCode);
        nextSearchParams.append("imageId", imageId);
        appendDefaultOptionsForProductToSearchParams({
            productType: value,
            searchParams: nextSearchParams,
        });
        const routeToPush = `/product/${value}?${nextSearchParams.toString()}`;
        router.push(routeToPush);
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

function appendDefaultOptionsForProductToSearchParams({
    productType,
    searchParams,
}: {
    productType: DisplayName;
    searchParams: URLSearchParams;
}) {
    switch (productType) {
        case "Mug":
            searchParams.append("size", "11oz");
            searchParams.append("color", "Black");
            return;
        case "Baseball Tee":
            searchParams.append("size", "L");
            searchParams.append("color", "Black/ White");
            return;
        case "Canvas":
            searchParams.append("size", '6" x 6"');
            searchParams.append("depth", "0.75''");
            return;
        case "Phone Case":
            searchParams.append("size", "iPhone 15");
            searchParams.append("surface", "Matte");
            return;
        case "Poster":
            searchParams.append("size", "10″ x 8″ (Horizontal)");
            searchParams.append("paper", "Matte");
            return;
        case "T Shirt":
        case "Hoodie":
        case "Sweatshirt":
            searchParams.append("size", "L");
            searchParams.append("color", "Black");
        default:
            return;
    }
}
