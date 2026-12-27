import { join } from "node:path";
import sharp from "sharp";
import { examples, productRange } from "@/lib/examples";
import { hasWhiteEdges } from "./hasWhiteBackground";

const SIZE = 32;

async function edgesOf(file: string) {
    const data = await sharp(join(process.cwd(), "public", file))
        .resize(SIZE, SIZE, { fit: "fill" })
        .ensureAlpha()
        .raw()
        .toBuffer();
    return hasWhiteEdges(Array.from(data), SIZE);
}

describe("hasWhiteEdges", () => {
    it.each([
        ...examples.map(({ imageSrc }) => imageSrc),
        ...Object.values(productRange).flatMap(({ photo, us }) =>
            us ? [photo, us.photo] : [photo],
        ),
    ])("real Printify photo %s can be blended", async (src) =>
        expect(await edgesOf(src)).toBe(true),
    );

    it("a photo taken in a room is shown as it is", async () => {
        expect(
            await edgesOf(
                "in-this-style-photograph-in-this-location-space-a-child-playing-with-fire-on-a-white-background.jpg",
            ),
        ).toBe(false);
    });

    it("a light grey background doesn't count as white", () => {
        expect(hasWhiteEdges(new Array(SIZE * SIZE * 4).fill(240), SIZE)).toBe(
            false,
        );
    });
});
