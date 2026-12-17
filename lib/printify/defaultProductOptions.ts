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
            return { size: "10″ x 8″ (Horizontal)", paper: "Matte" };
        case "T Shirt":
        case "Hoodie":
        case "Sweatshirt":
            return { size: "L", color: "Black" };
        default:
            return {};
    }
}

export function buildProductHref({
    productType,
    country,
    imageId,
}: {
    productType: DisplayName;
    country: string;
    imageId: string;
}): string {
    const searchParams = new URLSearchParams();
    searchParams.set("country", country);
    searchParams.set("imageId", imageId);
    const defaults = getDefaultOptionsForProduct(productType);
    for (const [key, value] of Object.entries(defaults)) {
        searchParams.set(key, value);
    }
    return `/product/${encodeURIComponent(productType)}?${searchParams.toString()}`;
}
