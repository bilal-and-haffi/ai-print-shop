import { photoUrlForPlacement } from "./photoUrlForPlacement";

const SRC =
    "https://images-api.printify.com/mockup/abc/1/2/tiger.jpg?camera_label=back";
const front = { position: "front", scale: 0.9, x: 0.5, y: 0.5 };

describe("photoUrlForPlacement", () => {
    it("keeps the photo and its camera", () => {
        const url = new URL(photoUrlForPlacement(SRC, front));
        expect(url.pathname).toBe("/mockup/abc/1/2/tiger.jpg");
        expect(url.searchParams.get("camera_label")).toBe("back");
    });

    it("changes when the design moves, and only then", () => {
        const before = photoUrlForPlacement(SRC, front);
        expect(photoUrlForPlacement(SRC, { ...front })).toBe(before);
        expect(
            photoUrlForPlacement(SRC, { ...front, position: "back" }),
        ).not.toBe(before);
        expect(photoUrlForPlacement(SRC, { ...front, scale: 0.8 })).not.toBe(
            before,
        );
    });
});
