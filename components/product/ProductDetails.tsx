"use client";

import { capitalize } from "lodash";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { COUNTRIES_WE_SELL_IN } from "@/app/data/consts";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Variant } from "@/interfaces/Printify/Variant";
import {
    ProductImage,
    ProductVariant,
    RetrieveProductResponse,
} from "@/interfaces/PrintifyTypes";
import { splitPromptOptions } from "@/lib/addOptionsToPrompt";
import { photoUrlForPlacement } from "@/lib/images/photoUrlForPlacement";
import { buildProductHref } from "@/lib/printify/defaultProductOptions";
import {
    DisplayName,
    getEnabledProductsForCountry,
    PRODUCT_LABELS,
} from "@/lib/printify/productsData";
import { FABRICS } from "@/lib/printify/sizing";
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
import { DELIVERY_PROMISE, FAULT_PROMISE, PromiseText } from "../Promises";
import { RegenerateImageButton } from "../RegenerateImageButton";
import { SiteFooter } from "../SiteFooter";
import { SizeTable } from "../SizeTable";
import { OptionChoices, PlacementChoices, Swatch } from "./ChoiceEditors";
import { ProductPhotos } from "./ProductPhotos";

const PRODUCT_ROW = "product";
const DESIGN_ROW = "design";

/** Light buttons with words, on the studio background. */
const stageButton =
    "flex h-11 items-center gap-1.5 rounded-lg border border-black/10 bg-white/80 px-3 text-sm font-medium text-black hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black disabled:opacity-50";

const rowButton =
    "rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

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

    /** The row being changed. Its choices replace the list of rows. */
    const [openRow, setOpenRow] = useState<string>();
    const lastOpenRow = useRef<string>();
    useEffect(() => {
        // Keyboard and screen reader users return to the row they opened.
        if (openRow) lastOpenRow.current = openRow;
        else if (lastOpenRow.current) {
            document
                .getElementById(`row-${lastOpenRow.current}`)
                ?.focus({ preventScroll: true });
        }
    }, [openRow]);

    const router = useRouter();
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

    const rows = optionTypes
        .map((type) => ({
            id: type,
            label:
                type === "color"
                    ? country === "US"
                        ? "Color"
                        : "Colour"
                    : capitalize(type),
            values: getCompatibleOptionValues(
                variants,
                optionTypes,
                selectedOptions,
                type,
            ),
        }))
        .filter(({ values }) => values.length > 0)
        .sort((a, b) => Number(b.id === "color") - Number(a.id === "color"));
    const openOption = rows.find(({ id }) => id === openRow);
    const label = PRODUCT_LABELS[productType].one;
    const fabric = FABRICS[productType];
    const openLabel =
        openOption?.label ?? (openRow === DESIGN_ROW ? "Design" : "Product");

    return (
        <>
            <main className="flex min-h-svh flex-col split:flex-row">
                <div className="relative -mb-5 min-h-[46svh] flex-1 split:mb-0">
                    <ProductPhotos
                        images={photos}
                        position={appliedPlacement.position}
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between px-2 pt-2 split:px-4 split:pt-4 [&>*]:pointer-events-auto">
                        <Link
                            href={`/?country=${country}&prompt=${encodeURIComponent(prompt)}`}
                            data-testid="Go back"
                            aria-label="Edit prompt"
                            title="Edit prompt"
                            className={stageButton}
                        >
                            <ChevronLeft
                                aria-hidden
                                className="-ml-1 h-4 w-4"
                            />
                            Edit
                        </Link>
                        <div className="flex gap-2">
                            <RegenerateImageButton
                                prompt={prompt}
                                country={country}
                                productType={productType}
                                className={stageButton}
                            />
                            <SaveForLaterDialogueAndButton
                                link={buildProductPath(
                                    selectedOptions,
                                    appliedPlacement,
                                )}
                                className={stageButton}
                            />
                        </div>
                    </div>
                    {placementUpdating && (
                        <p
                            role="status"
                            className="absolute left-1/2 top-16 flex h-9 -translate-x-1/2 items-center whitespace-nowrap rounded-lg bg-black px-3 text-sm font-medium text-white"
                        >
                            Updating mockups...
                        </p>
                    )}
                </div>

                <div className="relative rounded-t-2xl border-t border-line bg-background px-4 pt-5 split:flex split:w-[400px] split:flex-none split:flex-col split:justify-center split:rounded-none split:border-l split:border-t-0 split:px-8 split:lg:w-[460px]">
                    <div className="mx-auto w-full max-w-[560px]">
                        <h1 className="text-2xl font-semibold tracking-[-0.04em]">
                            {label}
                        </h1>
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                            &ldquo;{splitPromptOptions(prompt).text}&rdquo;
                        </p>

                        {!selectedVariant && (
                            <p role="alert" className="mt-3 text-sm">
                                Sorry this combination of options is unavailable
                            </p>
                        )}

                        {openRow ? (
                            <div className="mt-3">
                                <div className="mb-1 flex h-11 items-center justify-between text-[15px]">
                                    <span>
                                        {openLabel}
                                        {openRow === "color" && (
                                            <span className="ml-2 text-muted-foreground">
                                                {selectedOptions.color}
                                            </span>
                                        )}
                                    </span>
                                    <button
                                        type="button"
                                        autoFocus
                                        onClick={() => setOpenRow(undefined)}
                                        className={cn(
                                            rowButton,
                                            "-mr-3 h-11 px-3 font-medium text-foreground",
                                        )}
                                    >
                                        Done
                                    </button>
                                </div>
                                {openRow === PRODUCT_ROW && (
                                    <OptionChoices
                                        type={PRODUCT_ROW}
                                        label="Product"
                                        values={getEnabledProductsForCountry(
                                            country,
                                        ).map(
                                            ({ displayName }) =>
                                                PRODUCT_LABELS[displayName].one,
                                        )}
                                        selected={label}
                                        hexCodes={{}}
                                        onChange={(value) => {
                                            const next =
                                                getEnabledProductsForCountry(
                                                    country,
                                                ).find(
                                                    ({ displayName }) =>
                                                        PRODUCT_LABELS[
                                                            displayName
                                                        ].one === value,
                                                )!;
                                            setOpenRow(undefined);
                                            if (
                                                next.displayName !== productType
                                            ) {
                                                router.push(
                                                    buildProductHref({
                                                        productType:
                                                            next.displayName,
                                                        country,
                                                        imageId:
                                                            printifyImageId,
                                                    }),
                                                );
                                            }
                                        }}
                                    />
                                )}
                                {openOption && (
                                    <OptionChoices
                                        key={openOption.id}
                                        type={openOption.id}
                                        label={openOption.label}
                                        values={openOption.values}
                                        selected={
                                            selectedOptions[openOption.id]
                                        }
                                        hexCodes={hexCodes}
                                        onChange={(value) => {
                                            handleOptionChange(
                                                openOption.id,
                                                value,
                                            );
                                            // Colours stay open to try a few.
                                            if (openOption.id !== "color") {
                                                setOpenRow(undefined);
                                            }
                                        }}
                                    />
                                )}
                                {openRow === DESIGN_ROW && (
                                    <PlacementChoices
                                        placement={draftPlacement}
                                        sides={
                                            supportsFrontAndBack
                                                ? ["front", "back"]
                                                : []
                                        }
                                        disabled={placementUpdating}
                                        isDefault={placementsMatch(
                                            draftPlacement,
                                            defaultPlacement,
                                        )}
                                        onDraft={setDraftPlacement}
                                        onCommit={commitPlacement}
                                        onReset={() =>
                                            commitPlacement(defaultPlacement)
                                        }
                                    />
                                )}
                            </div>
                        ) : (
                            <div className="mt-2">
                                <Row
                                    id={PRODUCT_ROW}
                                    label="Product"
                                    value={label}
                                    actionLabel={`Change product: ${label}`}
                                    onOpen={() => setOpenRow(PRODUCT_ROW)}
                                />
                                {rows.map(({ id, label, values }) => (
                                    <Row
                                        key={id}
                                        id={id}
                                        label={label}
                                        value={selectedOptions[id]}
                                        // Nothing to choose between.
                                        onOpen={
                                            values.length > 1
                                                ? () => setOpenRow(id)
                                                : undefined
                                        }
                                    >
                                        {id === "color" && (
                                            <Swatch
                                                name={selectedOptions[id] ?? ""}
                                                hexCodes={
                                                    hexCodes[
                                                        selectedOptions[id]
                                                    ]
                                                }
                                                className="h-[18px] w-[18px]"
                                            />
                                        )}
                                    </Row>
                                ))}
                                <Row
                                    id={DESIGN_ROW}
                                    label="Design"
                                    value={
                                        supportsFrontAndBack
                                            ? capitalize(
                                                  appliedPlacement.position,
                                              )
                                            : "Size and position"
                                    }
                                    onOpen={() => setOpenRow(DESIGN_ROW)}
                                />
                            </div>
                        )}

                        <ul className="space-y-4 py-6">
                            {[DELIVERY_PROMISE, FAULT_PROMISE].map(
                                (promise) => (
                                    <li
                                        key={promise.title}
                                        className="flex gap-3"
                                    >
                                        <PromiseText {...promise} />
                                    </li>
                                ),
                            )}
                        </ul>
                        {fabric && (
                            <div className="border-b border-line">
                                <Detail title="Size guide">
                                    <SizeTable />
                                </Detail>
                                <Detail title="Fabric">{fabric}</Detail>
                            </div>
                        )}

                        {/* Price and button never leave the screen. */}
                        <div className="sticky bottom-0 -mx-4 flex items-center gap-5 border-t border-line bg-background px-4 py-3 split:mx-0 split:border-t-0 split:px-0 split:py-5">
                            {price && (
                                <div className="flex-none">
                                    <strong className="block text-xl font-semibold tabular-nums leading-6 tracking-[-0.02em]">
                                        {price}
                                    </strong>
                                    <span className="text-xs text-muted-foreground">
                                        Delivery included
                                    </span>
                                </div>
                            )}
                            <Button
                                onClick={onClick}
                                className="h-12 flex-1 rounded-lg text-base"
                                disabled={
                                    !price ||
                                    checkoutLoading ||
                                    placementUpdating
                                }
                            >
                                {checkoutLoading ? (
                                    <SmallLoadingSpinner className="fill-black" />
                                ) : (
                                    "Buy now"
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            </main>
            <SiteFooter />
        </>
    );
}

function Detail({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <details className="group border-t border-line">
            <summary
                className={cn(
                    rowButton,
                    "flex h-[54px] cursor-pointer list-none items-center justify-between text-[15px] [&::-webkit-details-marker]:hidden",
                )}
            >
                {title}
                <ChevronRight
                    aria-hidden
                    className="-mr-1 h-4 w-4 text-muted-foreground group-open:rotate-90"
                />
            </summary>
            <div className="pb-5 text-sm leading-relaxed text-muted-foreground">
                {children}
            </div>
        </details>
    );
}

function Row({
    id,
    label,
    value,
    actionLabel,
    onOpen,
    children,
}: {
    id: string;
    label: string;
    value?: string;
    /** Read out in place of "label: value". */
    actionLabel?: string;
    onOpen?: () => void;
    children?: React.ReactNode;
}) {
    const content = (
        <>
            <span className="text-muted-foreground">{label}</span>
            <span className="flex min-w-0 items-center gap-2.5 font-medium">
                {children}
                <span className="truncate">{value}</span>
                {onOpen && (
                    <ChevronRight
                        aria-hidden
                        className="-mr-1 h-4 w-4 flex-none text-muted-foreground"
                    />
                )}
            </span>
        </>
    );
    const className =
        "flex h-[54px] w-full items-center justify-between gap-4 border-b border-line text-[15px]";
    if (!onOpen) return <div className={className}>{content}</div>;
    return (
        <button
            type="button"
            id={`row-${id}`}
            aria-label={actionLabel ?? `${label}: ${value}`}
            onClick={onOpen}
            className={cn(
                className,
                "focus-visible:rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
        >
            {content}
        </button>
    );
}
