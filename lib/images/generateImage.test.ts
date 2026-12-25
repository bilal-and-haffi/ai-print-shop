jest.mock("ai", () => ({ generateImage: jest.fn(), generateText: jest.fn() }));

import { generateImage, generateText } from "ai";
import sharp from "sharp";
import {
    buildImagePrompt,
    buildTransparentImagePrompt,
    generateImageBase64,
} from "./generateImage";

async function png(alpha: number) {
    const image = await sharp({
        create: {
            width: 8,
            height: 8,
            channels: 4,
            background: { r: 255, g: 0, b: 0, alpha },
        },
    })
        .png()
        .toBuffer();
    return { image: { base64: image.toString("base64") } };
}

const PRODUCT_WORDS =
    /shirt|hoodie|mug|poster|canvas print|clothing|apparel|product|mockup|print/i;

describe("generateImage", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, "log").mockImplementation(() => undefined);
    });

    it("uses the transparent model only when asked, and retries a solid result", async () => {
        const solid = await png(1);
        const clear = await png(0);
        (generateImage as jest.Mock)
            .mockResolvedValueOnce(solid)
            .mockResolvedValueOnce(clear);

        await expect(
            generateImageBase64("Transparent background. a fox"),
        ).resolves.toBe(clear.image.base64);
        expect(generateImage).toHaveBeenCalledTimes(2);
        expect(generateText).not.toHaveBeenCalled();
    });

    it("fails instead of returning a solid image as transparent", async () => {
        (generateImage as jest.Mock).mockResolvedValue(await png(1));

        await expect(
            generateImageBase64("Transparent background. a fox"),
        ).rejects.toThrow("transparent");
    });

    it("never tells the model about a product, or it draws the product", () => {
        expect(buildImagePrompt("a neon tiger")).not.toMatch(PRODUCT_WORDS);
        expect(buildTransparentImagePrompt("a neon tiger")).not.toMatch(
            PRODUCT_WORDS,
        );
    });

    it("sends the customer's prompt unchanged inside the instruction", async () => {
        (generateText as jest.Mock).mockResolvedValue({
            files: [{ mediaType: "image/png", base64: "abc" }],
        });

        await expect(generateImageBase64("a neon tiger")).resolves.toBe("abc");
        expect(generateText).toHaveBeenCalledWith(
            expect.objectContaining({
                prompt: expect.stringContaining("a neon tiger"),
            }),
        );
    });
});
