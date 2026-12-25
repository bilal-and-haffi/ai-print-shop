import { analyticsUrl } from "./analyticsUrl";

describe("analyticsUrl", () => {
    it("drops the query and hash", () => {
        expect(analyticsUrl("https://x.test/a?secret=1#b")).toBe(
            "https://x.test/a",
        );
    });

    it("hides ids in the path", () => {
        expect(analyticsUrl("https://x.test/image/abc123?x=1")).toBe(
            "https://x.test/image/[imageId]",
        );
    });
});
