import { Variant } from "@/interfaces/Printify/Variant";
import {
    applyOptionChange,
    getCompatibleOptionValues,
    resolveSelectedOptions,
} from "./variantOptions";

function makeVariant(id: number, options: Record<string, string>): Variant {
    return {
        id,
        title: Object.values(options).join(" / "),
        options,
        placeholders: [{ position: "front", height: 1000, width: 1000 }],
    };
}

const mugVariants: Variant[] = [
    makeVariant(1, { size: "11oz", color: "Black" }),
    makeVariant(2, { size: "11oz", color: "Red" }),
    makeVariant(3, { size: "15oz", color: "White" }),
    makeVariant(4, { size: "15oz", color: "Blue" }),
];

const optionTypes = ["size", "color"];

describe("variantOptions", () => {
    it("preserves exact valid selections in resolveSelectedOptions", () => {
        const result = resolveSelectedOptions(mugVariants, optionTypes, {
            size: "11oz",
            color: "Red",
        });
        expect(result).toEqual({ size: "11oz", color: "Red" });
    });

    it("falls back cleanly when requested options are missing or invalid", () => {
        const result = resolveSelectedOptions(mugVariants, optionTypes, {
            size: "15oz",
            color: "Neon Pink",
        });
        expect(result).toEqual({ size: "15oz", color: "Blue" });

        const defaulted = resolveSelectedOptions(mugVariants, optionTypes, {});
        expect(defaulted).toEqual({ size: "11oz", color: "Black" });
    });

    it("filters compatible option values based on preceding selections", () => {
        expect(
            getCompatibleOptionValues(
                mugVariants,
                optionTypes,
                { size: "15oz", color: "Blue" },
                "size",
            ),
        ).toEqual(["11oz", "15oz"]);

        expect(
            getCompatibleOptionValues(
                mugVariants,
                optionTypes,
                { size: "15oz", color: "Blue" },
                "color",
            ),
        ).toEqual(["Blue", "White"]);
    });

    it("auto-snaps incompatible combinations when changing primary option", () => {
        const next = applyOptionChange(
            mugVariants,
            optionTypes,
            { size: "11oz", color: "Red" },
            "size",
            "15oz",
        );
        expect(next).toEqual({ size: "15oz", color: "Blue" });

        const exact = applyOptionChange(
            mugVariants,
            optionTypes,
            { size: "15oz", color: "White" },
            "color",
            "Blue",
        );
        expect(exact).toEqual({ size: "15oz", color: "Blue" });
    });
});
