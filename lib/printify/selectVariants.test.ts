import { Variant } from "@/interfaces/Printify/Variant";
import {
    getAvailablePositions,
    resolveValidPosition,
    selectProductVariants,
} from "./selectVariants";

function makeVariant(
    id: number,
    color: string,
    size: string,
    positions: string[] = ["front"],
): Variant {
    return {
        id,
        title: `${color} / ${size}`,
        options: { color, size },
        placeholders: positions.map((position) => ({
            position,
            height: 2400,
            width: 2400,
        })),
    };
}

describe("selectVariants", () => {
    it("returns all variants unchanged when catalog has <= 100 variants", () => {
        const variants = [
            makeVariant(1, "Aqua", "5XL"),
            makeVariant(2, "Black", "L"),
        ];
        expect(selectProductVariants(variants)).toEqual(variants);
    });

    it("slices to 100 variants while keeping popular colours and sizes", () => {
        const filler: Variant[] = [];
        for (let i = 0; i < 110; i++) {
            filler.push(makeVariant(1000 + i, `ObscureColor${i}`, "5XL"));
        }
        const popular = [
            makeVariant(1, "Black", "S"),
            makeVariant(2, "Black", "L"),
            makeVariant(3, "White", "M"),
            makeVariant(4, "Navy", "XL"),
            makeVariant(5, "Red", "2XL"),
        ];

        const selected = selectProductVariants([...filler, ...popular]);
        expect(selected).toHaveLength(100);

        const selectedIds = new Set(selected.map((v) => v.id));
        for (const variant of popular) {
            expect(selectedIds.has(variant.id)).toBe(true);
        }
    });

    it("extracts available placeholder positions and resolves fallbacks cleanly", () => {
        const teeVariants = [makeVariant(1, "Black", "L", ["front", "back"])];
        const mugVariants = [makeVariant(2, "Black", "11oz", ["front"])];

        expect(getAvailablePositions(teeVariants)).toEqual(["front", "back"]);
        expect(getAvailablePositions(mugVariants)).toEqual(["front"]);
        expect(resolveValidPosition("back", ["front", "back"])).toBe("back");
        expect(resolveValidPosition("back", ["front"])).toBe("front");
        expect(resolveValidPosition(undefined, ["front", "back"])).toBe(
            "front",
        );
    });
});
