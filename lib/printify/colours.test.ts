import fixture from "@/fixtures/print-clever-t-shirt.json";
import { getSwatch } from "./colours";

describe("getSwatch", () => {
    it("prefers Printify's own hex codes", () => {
        expect(getSwatch("Black", ["#010203"])).toEqual(["#010203"]);
    });

    it("falls back to the name when the codes are missing or odd", () => {
        expect(getSwatch("Navy")).toEqual(["#262c45"]);
        expect(getSwatch("Navy", ["url(x)"])).toEqual(["#262c45"]);
    });

    it("splits two-tone products", () => {
        expect(getSwatch("Black/ White")).toEqual(["#17181a", "#f4f5f7"]);
    });

    it("returns nothing for an unknown colour, so its name is shown", () => {
        expect(getSwatch("Galaxy Swirl")).toEqual([]);
        expect(getSwatch("Black/ Galaxy Swirl")).toEqual([]);
    });

    it("knows every colour of the real T shirt", () => {
        const names = new Set(fixture.variants.map((v) => v.options.color));
        const unknown = Array.from(names).filter(
            (name) => getSwatch(name).length === 0,
        );
        expect(unknown).toEqual([]);
    });
});
