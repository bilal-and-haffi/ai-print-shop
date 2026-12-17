"use client";
import { Button } from "@/components/ui/button";
import {
    ProductImage,
    ProductVariant,
    RetrieveProductResponse,
} from "@/interfaces/PrintifyTypes";
import { ImagesCarousel } from "../ImageCarousel";
import { useMemo, useState } from "react";
import { SmallLoadingSpinner } from "../loading/SmallLoadingSpinner";
import { Variant } from "@/interfaces/Printify/Variant";
import { Card, CardHeader, CardTitle, CardDescription } from "../ui/card";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { usePathname, useSearchParams } from "next/navigation";
import { SomethingWrongButton } from "../buttons/SomethingWrongButton";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";
import { DisplayName } from "@/lib/printify/productsData";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { capitalize } from "lodash";
import { SaveForLaterDialogueAndButton } from "../dialogues/SaveForLaterDialogueAndButton";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "../ui/select";
import { CountrySetter } from "../country/CountrySetter";
import { CountryPicker } from "../country/CountryPicker";
import { COUNTRIES_WE_SELL_IN } from "@/app/data/consts";
import { useToast } from "@/components/ui/use-toast";
import {
    applyOptionChange,
    getCompatibleOptionValues,
    resolveSelectedOptions,
} from "@/lib/printify/variantOptions";
import { Loader2 } from "lucide-react";

export interface Options {
    id: number;
    title: string;
}

export interface Placement {
    position: string;
    scale: number;
    x: number;
    y: number;
}

const DEFAULT_PLACEMENT: Placement = {
    position: "front",
    scale: 0.7,
    x: 0.5,
    y: 0.5,
};

function isDefaultPlacement(placement: Placement, defaultPosition: string) {
    return (
        placement.position === defaultPosition &&
        Math.abs(placement.scale - DEFAULT_PLACEMENT.scale) < 0.001 &&
        Math.abs(placement.x - DEFAULT_PLACEMENT.x) < 0.001 &&
        Math.abs(placement.y - DEFAULT_PLACEMENT.y) < 0.001
    );
}

export function ProductDetails({
    retrievedProduct,
    variants,
    printifyImageId,
    pricesByVariantId,
    availablePositions,
    initialPlacement,
    productType,
}: {
    retrievedProduct: RetrieveProductResponse;
    variants: Variant[];
    printifyImageId: string;
    pricesByVariantId: Record<number, number>;
    availablePositions: string[];
    initialPlacement: Placement;
    productType: DisplayName;
}) {
    const [checkoutLoading, setCheckoutLoading] = useState(false);
    const [productImages, setProductImages] = useState<ProductImage[]>(
        retrievedProduct.images,
    );
    const [appliedPlacement, setAppliedPlacement] =
        useState<Placement>(initialPlacement);
    const [draftPlacement, setDraftPlacement] =
        useState<Placement>(initialPlacement);
    const [placementUpdating, setPlacementUpdating] = useState(false);

    const { toast } = useToast();
    const { options } = retrievedProduct;

    const optionTypes = useMemo(
        () => options.map(({ type }) => type),
        [options],
    );

    const searchParams = useSearchParams();
    const pathname = usePathname();
    const country = searchParams.get("country") as CountryCode;

    const [selectedOptions, setSelectedOptions] = useState<
        Record<string, string>
    >(() => {
        const requested: Record<string, string | null> = {};
        for (const type of optionTypes) {
            requested[type] = searchParams.get(type);
        }
        return resolveSelectedOptions(variants, optionTypes, requested);
    });

    const selectedVariant = useMemo(
        () =>
            variants.find((variant) =>
                optionTypes.every(
                    (type) => variant.options[type] === selectedOptions[type],
                ),
            ),
        [variants, optionTypes, selectedOptions],
    );

    const filteredImages = useMemo(() => {
        if (!selectedVariant) return productImages;
        const matching = productImages.filter((image) =>
            image.variant_ids.includes(selectedVariant.id),
        );
        return matching.length > 0 ? matching : productImages;
    }, [selectedVariant, productImages]);

    const selectedProductVariant = useMemo(() => {
        return retrievedProduct.variants.find(
            (variant) => variant.id === selectedVariant?.id,
        ) as ProductVariant | undefined;
    }, [selectedVariant, retrievedProduct.variants]);

    const sellingPriceInLocalCurrency = selectedProductVariant
        ? pricesByVariantId[selectedProductVariant.id]
        : undefined;

    function buildProductPath(
        nextOptions: Record<string, string>,
        nextPlacement: Placement,
    ): string {
        const nextParams = new URLSearchParams();
        if (country) nextParams.set("country", country);
        nextParams.set("imageId", printifyImageId);
        for (const type of optionTypes) {
            if (nextOptions[type]) {
                nextParams.set(type, nextOptions[type]);
            }
        }
        nextParams.set("position", nextPlacement.position);
        nextParams.set("scale", String(nextPlacement.scale));
        nextParams.set("x", String(nextPlacement.x));
        nextParams.set("y", String(nextPlacement.y));
        return `${pathname}?${nextParams.toString()}`;
    }

    function syncUrl(
        nextOptions: Record<string, string>,
        nextPlacement: Placement,
    ) {
        if (typeof window !== "undefined") {
            window.history.replaceState(
                null,
                "",
                buildProductPath(nextOptions, nextPlacement),
            );
        }
    }

    function handleOptionChange(changedType: string, value: string) {
        const nextOptions = applyOptionChange(
            variants,
            optionTypes,
            selectedOptions,
            changedType,
            value,
        );
        setSelectedOptions(nextOptions);
        syncUrl(nextOptions, appliedPlacement);
    }

    async function commitPlacement(nextPlacement: Placement) {
        if (placementUpdating) return;
        setDraftPlacement(nextPlacement);
        setPlacementUpdating(true);
        try {
            const response = await fetch("/api/products/placement", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    productId: retrievedProduct.id,
                    imageId: printifyImageId,
                    country,
                    productType,
                    position: nextPlacement.position,
                    scale: nextPlacement.scale,
                    x: nextPlacement.x,
                    y: nextPlacement.y,
                }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !Array.isArray(data.images)) {
                setDraftPlacement(appliedPlacement);
                toast({
                    title: "Couldn't update placement",
                    description:
                        data.error ?? "Something went wrong. Please try again.",
                    variant: "destructive",
                });
                return;
            }
            setProductImages(data.images);
            setAppliedPlacement(nextPlacement);
            setDraftPlacement(nextPlacement);
            syncUrl(selectedOptions, nextPlacement);
        } catch (error) {
            console.error({ msg: "Placement update failed", error });
            setDraftPlacement(appliedPlacement);
            toast({
                title: "Couldn't update placement",
                description: "Something went wrong. Please try again.",
                variant: "destructive",
            });
        } finally {
            setPlacementUpdating(false);
        }
    }

    const onClick = async () => {
        if (
            !selectedVariant ||
            !sellingPriceInLocalCurrency ||
            checkoutLoading
        ) {
            return;
        }
        setCheckoutLoading(true);
        try {
            const response = await fetch("/checkout", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    productId: retrievedProduct.id,
                    orderVariantId: selectedVariant.id,
                    country,
                }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data.url) {
                toast({
                    title: "Checkout failed",
                    description:
                        data.error ?? "Something went wrong. Please try again.",
                    variant: "destructive",
                });
                setCheckoutLoading(false);
                return;
            }
            window.location.href = data.url;
        } catch (error) {
            console.error({ msg: "Checkout request failed", error });
            toast({
                title: "Checkout failed",
                description: "Something went wrong. Please try again.",
                variant: "destructive",
            });
            setCheckoutLoading(false);
        }
    };

    const priceCurrencyPrefix = country === "GB" ? `£` : `$`;

    const priceString =
        priceCurrencyPrefix +
        (sellingPriceInLocalCurrency ? `${sellingPriceInLocalCurrency}` : "");

    if (!country) {
        console.error("No country on product page");
        return <CountrySetter />;
    }

    if (COUNTRIES_WE_SELL_IN.indexOf(country) === -1) {
        return <CountryPicker />;
    }

    const supportsFrontAndBack =
        availablePositions.includes("front") &&
        availablePositions.includes("back");
    const defaultPosition = availablePositions.includes("front")
        ? "front"
        : (availablePositions[0] ?? "front");

    const currentProductPath = buildProductPath(
        selectedOptions,
        appliedPlacement,
    );

    if (!selectedVariant) {
        console.warn("No selected variant");
        return (
            <>
                <p>Sorry this combination of options is unavailable</p>
                <div
                    id="selectContainer"
                    className="flex justify-between gap-2"
                >
                    {optionTypes.map((type) => (
                        <Select
                            key={type}
                            onValueChange={(value) =>
                                handleOptionChange(type, value)
                            }
                            value={selectedOptions[type] || undefined}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder={capitalize(type)} />
                            </SelectTrigger>
                            <SelectContent>
                                {getCompatibleOptionValues(
                                    variants,
                                    optionTypes,
                                    selectedOptions,
                                    type,
                                ).map((value) => (
                                    <SelectItem key={value} value={value}>
                                        {value}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    ))}
                </div>
            </>
        );
    }

    return (
        <div className="flex w-full flex-col items-center justify-center text-center">
            {productImages ? (
                <ImagesCarousel images={filteredImages} />
            ) : (
                <div>Product Not Available</div>
            )}
            <div className="mt-4 flex w-full flex-col gap-2">
                <div
                    id="selectContainer"
                    className="flex justify-between gap-2"
                >
                    {optionTypes.map((type) => (
                        <Select
                            key={type}
                            onValueChange={(value) =>
                                handleOptionChange(type, value)
                            }
                            value={selectedOptions[type] || undefined}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder={capitalize(type)} />
                            </SelectTrigger>
                            <SelectContent>
                                {getCompatibleOptionValues(
                                    variants,
                                    optionTypes,
                                    selectedOptions,
                                    type,
                                ).map((value) => (
                                    <SelectItem key={value} value={value}>
                                        {value}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    ))}
                </div>

                <Dialog>
                    <DialogTrigger asChild className="w-full">
                        <Button variant={"outline"}>Customise</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Customise</DialogTitle>
                        </DialogHeader>
                        {supportsFrontAndBack && (
                            <div className="flex flex-col gap-2">
                                <Button
                                    variant={
                                        draftPlacement.position === "front"
                                            ? "default"
                                            : "secondary"
                                    }
                                    className="w-full"
                                    disabled={placementUpdating}
                                    onClick={() => {
                                        commitPlacement({
                                            ...draftPlacement,
                                            position: "front",
                                        });
                                    }}
                                >
                                    Position Image on Front
                                </Button>
                                <Button
                                    variant={
                                        draftPlacement.position === "back"
                                            ? "default"
                                            : "secondary"
                                    }
                                    className="w-full"
                                    disabled={placementUpdating}
                                    onClick={() => {
                                        commitPlacement({
                                            ...draftPlacement,
                                            position: "back",
                                        });
                                    }}
                                >
                                    Position Image on Back
                                </Button>
                            </div>
                        )}
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="scale-slider">
                                Scale: {Math.round(draftPlacement.scale * 100)}%
                            </Label>
                            <Slider
                                id="scale-slider"
                                value={[draftPlacement.scale]}
                                max={1}
                                min={0.1}
                                step={0.1}
                                disabled={placementUpdating}
                                onValueChange={(value) => {
                                    setDraftPlacement((prev) => ({
                                        ...prev,
                                        scale: value[0],
                                    }));
                                }}
                                onValueCommit={(value) => {
                                    commitPlacement({
                                        ...draftPlacement,
                                        scale: value[0],
                                    });
                                }}
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="x-slider">
                                Horizontal (X):{" "}
                                {Math.round(draftPlacement.x * 100)}%
                            </Label>
                            <Slider
                                id="x-slider"
                                value={[draftPlacement.x]}
                                max={1}
                                min={0.1}
                                step={0.1}
                                disabled={placementUpdating}
                                onValueChange={(value) => {
                                    setDraftPlacement((prev) => ({
                                        ...prev,
                                        x: value[0],
                                    }));
                                }}
                                onValueCommit={(value) => {
                                    commitPlacement({
                                        ...draftPlacement,
                                        x: value[0],
                                    });
                                }}
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="y-slider">
                                Vertical (Y):{" "}
                                {Math.round(draftPlacement.y * 100)}%
                            </Label>
                            <Slider
                                id="y-slider"
                                value={[draftPlacement.y]}
                                max={1}
                                min={0.1}
                                step={0.1}
                                disabled={placementUpdating}
                                onValueChange={(value) => {
                                    setDraftPlacement((prev) => ({
                                        ...prev,
                                        y: value[0],
                                    }));
                                }}
                                onValueCommit={(value) => {
                                    commitPlacement({
                                        ...draftPlacement,
                                        y: value[0],
                                    });
                                }}
                            />
                        </div>
                        {placementUpdating && (
                            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>Updating mockups...</span>
                            </div>
                        )}
                        {!isDefaultPlacement(
                            draftPlacement,
                            defaultPosition,
                        ) && (
                            <Button
                                variant="outline"
                                className="w-full"
                                disabled={placementUpdating}
                                onClick={() => {
                                    commitPlacement({
                                        ...DEFAULT_PLACEMENT,
                                        position: defaultPosition,
                                    });
                                }}
                            >
                                Reset placement
                            </Button>
                        )}
                    </DialogContent>
                </Dialog>

                <Card>
                    <CardHeader>
                        <CardTitle>{priceString}</CardTitle>
                        <CardDescription>Free shipping</CardDescription>
                    </CardHeader>
                </Card>
            </div>

            <div className="mt-4 flex w-full flex-col items-center gap-4">
                <Button
                    onClick={onClick}
                    className="w-full bg-blue-500 text-white hover:bg-blue-700"
                    disabled={!sellingPriceInLocalCurrency || checkoutLoading}
                >
                    {checkoutLoading ? (
                        <div className="flex flex-row items-center">
                            <SmallLoadingSpinner className="fill-white" />
                        </div>
                    ) : (
                        <>Buy now</>
                    )}
                </Button>

                <SaveForLaterDialogueAndButton link={currentProductPath} />

                <SomethingWrongButton />
            </div>
        </div>
    );
}
