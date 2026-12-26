import {
    addOptionsToPrompt,
    splitPromptOptions,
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

describe("splitPromptOptions", () => {
    it.each([
        { style: "Pixel Art", background: "Transparent" },
        { style: "Anime", background: "Full scene" },
        { style: "None", background: "Transparent" },
        { style: "None", background: "Full scene" },
    ])("undoes %j", ({ style, background }) => {
        const stored = addOptionsToPrompt({
            style,
            background,
            location: "None",
            decodedPrompt: "a fox. In this style: mine",
        });
        expect(splitPromptOptions(stored)).toEqual({
            text: "a fox. In this style: mine",
            style,
            transparent: background === "Transparent",
        });
    });
});
