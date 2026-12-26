"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { capitalize } from "lodash";
import { COUNTRIES_WE_SELL_IN } from "@/app/data/consts";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Variant } from "@/interfaces/Printify/Variant";
import {
    ProductImage,
    ProductVariant,
    RetrieveProductResponse,
} from "@/interfaces/PrintifyTypes";
import { photoUrlForPlacement } from "@/lib/images/photoUrlForPlacement";
import { getSwatch, isLightSwatch } from "@/lib/printify/colours";
import { DisplayName } from "@/lib/printify/productsData";
import {
    applyOptionChange,
    getCompatibleOptionValues,
    resolveSelectedOptions,
} from "@/lib/printify/variantOptions";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";
import { cn } from "@/lib/utils";
import { CountryPicker } from "../country/CountryPicker";
import { CountrySetter } from "../country/CountrySetter";
import { SaveForLaterDialogueAndButton } from "../dialogues/SaveForLaterDialogueAndButton";
import { SmallLoadingSpinner } from "../loading/SmallLoadingSpinner";
import { PageShell } from "../PageShell";
import { RegenerateImageButton } from "../RegenerateImageButton";
import { SiteFooter } from "../SiteFooter";
import { OptionPicker, pillClass } from "./OptionPicker";
import { PlacementSliders } from "./PlacementSliders";
import { ProductPhotos } from "./ProductPhotos";
import { ProductSwitcher } from "./ProductSwitcher";

/** Products that are white themselves, whatever colour their trim is. */
const WHITE_PRODUCTS: DisplayName[] = ["Mug", "Poster", "Canvas", "Phone Case"];

const roundButton =
    "glass-panel-solid flex h-11 w-11 items-center justify-center rounded-full border-glass-line bg-glass-solid p-0 hover:bg-accent";

export interface Placement {
    position: string;
    scale: number;
    x: number;
    y: number;
}

function placementsMatch(a: Placement, b: Placement) {
    return (
        a.position === b.position &&
        Math.abs(a.scale - b.scale) < 0.001 &&
        Math.abs(a.x - b.x) < 0.001 &&
        Math.abs(a.y - b.y) < 0.001
    );
}

export function ProductDetails({
    retrievedProduct,
    variants,
    printifyImageId,
    pricesByVariantId,
    availablePositions,
    initialPlacement,
    defaultScale,
    productType,
    prompt,
}: {
    retrievedProduct: RetrieveProductResponse;
    variants: Variant[];
    printifyImageId: string;
    pricesByVariantId: Record<number, number>;
    availablePositions: string[];
    initialPlacement: Placement;
    defaultScale: number;
    productType: DisplayName;
    prompt: string;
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

    const [adjusting, setAdjusting] = useState(false);

    // The photo is sized to the room the panel leaves on a phone.
    const stageRef = useRef<HTMLElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const panel = panelRef.current;
        if (!panel) return;
        const observer = new ResizeObserver(() => {
            stageRef.current?.style.setProperty(
                "--panel-height",
                `${panel.offsetHeight}px`,
            );
        });
        observer.observe(panel);
        return () => observer.disconnect();
    }, []);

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

    const photos = useMemo(
        () =>
            filteredImages.map((image) => ({
                ...image,
                src: photoUrlForPlacement(image.src, appliedPlacement),
            })),
        [filteredImages, appliedPlacement],
    );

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
            checkoutLoading ||
            placementUpdating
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

    if (!country || !COUNTRIES_WE_SELL_IN.includes(country)) {
        return (
            <PageShell>
                {country ? <CountryPicker /> : <CountrySetter />}
            </PageShell>
        );
    }

    const price = sellingPriceInLocalCurrency
        ? `${country === "GB" ? "£" : "$"}${sellingPriceInLocalCurrency}`
        : undefined;

    const supportsFrontAndBack =
        availablePositions.includes("front") &&
        availablePositions.includes("back");
    const defaultPlacement: Placement = {
        position: availablePositions.includes("front")
            ? "front"
            : (availablePositions[0] ?? "front"),
        scale: defaultScale,
        x: 0.5,
        y: 0.5,
    };

    const hexCodes: Record<string, string[] | undefined> = {};
    for (const { type, values } of options) {
        if (type !== "color") continue;
        for (const { title, colors } of values) hexCodes[title] = colors;
    }
    const colour = selectedOptions.color;
    const pale =
        WHITE_PRODUCTS.includes(productType) ||
        (colour !== undefined &&
            isLightSwatch(getSwatch(colour, hexCodes[colour])));

    const pickers = optionTypes
        .map((type) => ({
            type,
            values: getCompatibleOptionValues(
                variants,
                optionTypes,
                selectedOptions,
                type,
            ),
        }))
        .sort(
            (a, b) => Number(b.type === "color") - Number(a.type === "color"),
        );
    // Nothing to choose, so it is named under the title instead.
    const fixedDetails = pickers
        .filter(({ type, values }) => type !== "color" && values.length === 1)
        .map(({ type, values }) => `${capitalize(type)} ${values[0]}`);
    const summary = [colour, ...fixedDetails, "delivery included"]
        .filter(Boolean)
        .join(", ");

    return (
        <>
            <main
                ref={stageRef}
                className="relative flex min-h-svh flex-col pt-[260px] split:flex-row split:items-center split:justify-end split:px-6 split:py-20"
            >
                <h1 className="sr-only">{productType}</h1>
                <ProductPhotos
                    images={photos}
                    position={appliedPlacement.position}
                    pale={pale}
                />

                <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between px-4 pt-4 split:px-6 [&>*]:pointer-events-auto">
                    <Link
                        href={`/create?country=${country}&prompt=${encodeURIComponent(prompt)}`}
                        data-testid="Go back"
                        aria-label="Edit prompt"
                        title="Edit prompt"
                        className={roundButton}
                    >
                        <ChevronLeft aria-hidden className="h-5 w-5" />
                    </Link>
                    <RegenerateImageButton
                        prompt={prompt}
                        country={country}
                        className={roundButton}
                    />
                </div>

                {placementUpdating && (
                    <p
                        role="status"
                        className="glass-panel-solid absolute left-1/2 top-4 flex h-11 -translate-x-1/2 items-center whitespace-nowrap px-4 text-sm split:left-[34%]"
                    >
                        Updating mockups...
                    </p>
                )}

                <div className="relative mx-auto mt-auto w-full max-w-[584px] px-3 pb-5 split:mx-0 split:mt-0 split:w-[400px] split:flex-shrink-0 split:p-0 split:lg:w-[440px]">
                    <div
                        ref={panelRef}
                        className="glass-panel-solid flex flex-col gap-4 px-[18px] pt-5"
                    >
                        <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <ProductSwitcher
                                    productType={productType}
                                    imageId={printifyImageId}
                                />
                                <p className="-mt-1 text-sm text-muted-foreground first-letter:uppercase">
                                    {summary}
                                </p>
                            </div>
                            {price && (
                                <strong className="text-[28px] font-semibold tracking-[-0.03em]">
                                    {price}
                                </strong>
                            )}
                        </div>

                        {!selectedVariant && (
                            <p role="alert" className="text-sm">
                                Sorry this combination of options is unavailable
                            </p>
                        )}

                        {adjusting ? (
                            <PlacementSliders
                                placement={draftPlacement}
                                disabled={placementUpdating}
                                onDraft={setDraftPlacement}
                                onCommit={commitPlacement}
                                isDefault={placementsMatch(
                                    draftPlacement,
                                    defaultPlacement,
                                )}
                                onReset={() =>
                                    commitPlacement(defaultPlacement)
                                }
                            />
                        ) : (
                            pickers
                                .filter(
                                    ({ type, values }) =>
                                        type === "color" || values.length > 1,
                                )
                                .map(({ type, values }) => (
                                    <OptionPicker
                                        key={type}
                                        type={type}
                                        values={values}
                                        selected={selectedOptions[type]}
                                        hexCodes={hexCodes}
                                        onChange={(value) =>
                                            handleOptionChange(type, value)
                                        }
                                    />
                                ))
                        )}

                        <div
                            role="group"
                            aria-label="Design position"
                            className="grid auto-cols-fr grid-flow-col gap-2"
                        >
                            {supportsFrontAndBack &&
                                ["front", "back"].map((position) => {
                                    const selected =
                                        draftPlacement.position === position;
                                    return (
                                        <button
                                            key={position}
                                            type="button"
                                            aria-pressed={selected}
                                            disabled={placementUpdating}
                                            className={pillClass(selected)}
                                            onClick={() => {
                                                if (selected) return;
                                                commitPlacement({
                                                    ...draftPlacement,
                                                    position,
                                                });
                                            }}
                                        >
                                            {capitalize(position)}
                                        </button>
                                    );
                                })}
                            <button
                                type="button"
                                aria-expanded={adjusting}
                                className={cn(
                                    pillClass(false),
                                    adjusting && "ring-2 ring-primary",
                                )}
                                onClick={() => setAdjusting(!adjusting)}
                            >
                                {adjusting ? "Done" : "Adjust"}
                            </button>
                        </div>

                        {/* Sticks to the screen when the panel is taller. */}
                        <div className="sticky bottom-0 -mx-[18px] flex gap-2 rounded-b-[27px] px-[18px] pb-[18px] [@media(max-height:640px)]:bg-card">
                            <Button
                                onClick={onClick}
                                className="h-14 flex-1 rounded-2xl text-base font-bold"
                                disabled={
                                    !price ||
                                    checkoutLoading ||
                                    placementUpdating
                                }
                            >
                                {checkoutLoading ? (
                                    <SmallLoadingSpinner className="fill-white" />
                                ) : (
                                    "Buy now"
                                )}
                            </Button>
                            <SaveForLaterDialogueAndButton
                                link={buildProductPath(
                                    selectedOptions,
                                    appliedPlacement,
                                )}
                            />
                        </div>
                    </div>
                </div>
            </main>
            <SiteFooter />
        </>
    );
}
