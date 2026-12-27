import { getExamplePrompt, getRangeItem, productRange } from "./examples";

describe("productRange", () => {
    it("shows a different design on every product", () => {
        const ids = Object.values(productRange).map((d) => d.printifyImageId);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(getExamplePrompt(id)).toBeTruthy();
    });

    it("links to the version in the photo, per country", () => {
        const colour = (country: "GB" | "US") =>
            new URL(
                getRangeItem("Sweatshirt", country).href,
                "https://example.com",
            ).searchParams.get("color");
        expect(colour("GB")).toBe("Sand");
        expect(colour("US")).toBe("Black");
        expect(getRangeItem("Sweatshirt", "US").photo).not.toBe(
            getRangeItem("Sweatshirt", "GB").photo,
        );
    });

    it("keeps the default choices that aren't changed", () => {
        expect(getRangeItem("Poster", "GB").href).toContain("paper=Fine+Art");
    });
});
