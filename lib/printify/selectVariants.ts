import { Variant } from "@/interfaces/Printify/Variant";

export const MAX_PRINTIFY_VARIANTS = 100;

const POPULAR_COLOURS = [
    "Black",
    "White",
    "Navy",
    "Dark Heather",
    "Sport Grey",
    "Heather Grey",
    "Charcoal",
    "Red",
    "Royal",
    "Military Green",
    "Forest Green",
    "Maroon",
    "Light Blue",
    "Sand",
    "Black/ White",
];

const POPULAR_SIZES = [
    "S",
    "M",
    "L",
    "XL",
    "2XL",
    "11oz",
    "15oz",
    "iPhone 15",
    "iPhone 15 Pro",
    "iPhone 15 Pro Max",
    "iPhone 14",
    '8" x 8"', // the square poster on the home page
];

const COLOUR_RANK = new Map(
    POPULAR_COLOURS.map((c, idx) => [c.toLowerCase(), idx]),
);
const SIZE_RANK = new Map(
    POPULAR_SIZES.map((s, idx) => [s.toLowerCase(), idx]),
);

function scoreVariant(variant: Variant): number {
    let score = 0;
    const color = variant.options?.color?.trim().toLowerCase();
    const size = variant.options?.size?.trim().toLowerCase();

    if (color !== undefined) {
        const rank = COLOUR_RANK.get(color);
        if (rank !== undefined) {
            score += 1000 + (POPULAR_COLOURS.length - rank) * 20;
        }
    }

    if (size !== undefined) {
        const rank = SIZE_RANK.get(size);
        if (rank !== undefined) {
            score += 100 + (POPULAR_SIZES.length - rank);
        }
    }

    return score;
}

export function selectProductVariants(
    catalogVariants: Variant[],
    maxVariants: number = MAX_PRINTIFY_VARIANTS,
): Variant[] {
    if (catalogVariants.length <= maxVariants) {
        return catalogVariants;
    }

    return catalogVariants
        .map((variant, index) => ({
            variant,
            index,
            score: scoreVariant(variant),
        }))
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .slice(0, maxVariants)
        .map((entry) => entry.variant);
}

export function getAvailablePositions(catalogVariants: Variant[]): string[] {
    const positions = new Set<string>();
    for (const variant of catalogVariants) {
        if (!Array.isArray(variant.placeholders)) continue;
        for (const placeholder of variant.placeholders) {
            if (placeholder?.position) {
                positions.add(placeholder.position);
            }
        }
        if (positions.size > 0) {
            break;
        }
    }
    return positions.size > 0 ? Array.from(positions) : ["front"];
}

export function resolveValidPosition(
    requested: string | undefined,
    availablePositions: string[],
): string {
    if (requested && availablePositions.includes(requested)) {
        return requested;
    }
    return availablePositions[0] ?? "front";
}
