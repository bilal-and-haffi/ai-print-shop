import {
    addOptionsToPrompt,
    wantsTransparentBackground,
} from "./addOptionsToPrompt";

describe("addOptionsToPrompt", () => {
    it("should return original prompt if location and style were none", () => {
        const result = addOptionsToPrompt({
            style: "None",
            location: "None",
            decodedPrompt: "Example",
        });
        expect(result).toBe("Example");
    });

    it("stores the transparent choice in the prompt, once", () => {
        const options = {
            style: "Anime",
            location: "None",
            background: "Transparent",
        };
        const first = addOptionsToPrompt({
            ...options,
            decodedPrompt: "a fox",
        });
        expect(first).toBe(
            "Transparent background. In this style: Anime. a fox",
        );
        expect(wantsTransparentBackground(first)).toBe(true);

        const again = addOptionsToPrompt({
            style: "None",
            location: "None",
            background: "Transparent",
            decodedPrompt: first,
        });
        expect(again).toBe(first);
    });

    it("leaves full scenes alone", () => {
        const result = addOptionsToPrompt({
            style: "None",
            location: "None",
            background: "Full scene",
            decodedPrompt: "a fox",
        });
        expect(result).toBe("a fox");
        expect(wantsTransparentBackground(result)).toBe(false);
    });
});
