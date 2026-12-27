import { Variant } from "@/interfaces/Printify/Variant";
import { DisplayName } from "@/lib/printify/productsData";

export function getDefaultOptionsForProduct(
    productType: DisplayName,
): Record<string, string> {
    switch (productType) {
        case "Mug":
            return { size: "11oz", color: "Black" };
        case "Baseball Tee":
            return { size: "L", color: "Black/ White" };
        case "Canvas":
            return { size: '6" x 6"', depth: "0.75''" };
        case "Phone Case":
            return { size: "iPhone 15", surface: "Matte" };
        case "Poster":
            return { size: "10″ x 8″ (Horizontal)", paper: "Fine Art" };
        case "T Shirt":
        case "Hoodie":
        case "Sweatshirt":
            return { size: "L", color: "Black" };
        default:
            return {};
    }
}

const CLOTHING: DisplayName[] = [
    "T Shirt",
    "Hoodie",
    "Sweatshirt",
    "Baseball Tee",
];
const MAX_CLOTHING_SCALE = 0.9;

/**
 * Largest size that shows a whole square design. Printify's scale is a share of
 * the print area's width, so on wide, short areas (hoodie front, mug) anything
 * above height / width gets cut off. Steps of 0.1, like the size slider.
 * Sizes of one product differ in shape, so this uses the one shown first.
 */
export function getDefaultScale(
    productType: DisplayName,
    catalogVariants: Variant[],
    position: string,
): number {
    const max = CLOTHING.includes(productType) ? MAX_CLOTHING_SCALE : 1;
    const findArea = (variant?: Variant) =>
        variant?.placeholders?.find(
            (placeholder) => placeholder.position === position,
        );
    const defaults = Object.entries(getDefaultOptionsForProduct(productType));
    const shownFirst = catalogVariants.find((variant) =>
        defaults.every(([key, value]) => variant.options?.[key] === value),
    );
    const area = findArea(shownFirst) ?? findArea(catalogVariants[0]);
    if (!area?.width || !area?.height) return 0.7;
    const fit = Math.min(max, area.height / area.width);
    return Math.max(0.1, Math.floor(fit * 10 + 1e-6) / 10);
}

export function buildProductHref({
    productType,
    country,
    imageId,
    options,
}: {
    productType: DisplayName;
    country: string;
    imageId: string;
    /** Choices that differ from the defaults, such as the colour. */
    options?: Record<string, string>;
}): string {
    const searchParams = new URLSearchParams();
    searchParams.set("country", country);
    searchParams.set("imageId", imageId);
    const chosen = { ...getDefaultOptionsForProduct(productType), ...options };
    for (const [key, value] of Object.entries(chosen)) {
        searchParams.set(key, value);
    }
    return `/product/${encodeURIComponent(productType)}?${searchParams.toString()}`;
}
