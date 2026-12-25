jest.mock("ai", () => ({ generateText: jest.fn() }));

import { generateText } from "ai";
import { buildImagePrompt, generateImageBase64 } from "./generateImage";

const PRODUCT_WORDS =
    /shirt|hoodie|mug|poster|canvas print|clothing|apparel|product|mockup|print/i;

describe("generateImage", () => {
    it("never tells the model about a product, or it draws the product", () => {
        expect(buildImagePrompt("a neon tiger")).not.toMatch(PRODUCT_WORDS);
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
