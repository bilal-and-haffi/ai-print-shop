import { Variant } from "@/interfaces/Printify/Variant";
import { getDefaultScale } from "./defaultProductOptions";
import { DisplayName } from "./productsData";

const variants = (width: number, height: number) =>
    [
        { id: 1, placeholders: [{ position: "front", width, height }] },
    ] as unknown as Variant[];

describe("getDefaultScale", () => {
    // Real print area sizes from Printify, Dec 2026.
    it.each<[DisplayName, number, number, number]>([
        ["T Shirt", 3300, 4180, 0.9],
        ["Hoodie", 3319, 2212, 0.6],
        ["Mug", 2409, 1181, 0.4],
        ["Poster", 2100, 1500, 0.7],
        ["Phone Case", 1152, 1853, 1],
    ])("%s fits a whole square design", (product, width, height, expected) => {
        const scale = getDefaultScale(
            product,
            variants(width, height),
            "front",
        );
        expect(scale).toBe(expected);
        expect(scale * width).toBeLessThanOrEqual(height);
    });

    it("uses the shape of the variant customers see first", () => {
        const canvas = [
            {
                id: 1,
                options: { size: '16" x 12"', depth: "0.75''" },
                placeholders: [
                    { position: "front", width: 3600, height: 2700 },
                ],
            },
            {
                id: 2,
                options: { size: '6" x 6"', depth: "0.75''" },
                placeholders: [
                    { position: "front", width: 1800, height: 1800 },
                ],
            },
        ] as unknown as Variant[];
        expect(getDefaultScale("Canvas", canvas, "front")).toBe(1);
    });

    it("falls back when Printify gives no size", () => {
        expect(getDefaultScale("Mug", [], "front")).toBe(0.7);
    });
});
