import { generateText } from "ai";
import { IMAGE_MODEL } from "@/lib/ai/models";

/**
 * Generates a square print design and returns it as base64 (no data: prefix).
 */
export async function generateImageBase64(prompt: string): Promise<string> {
    console.log("Generating image", { model: IMAGE_MODEL, prompt });

    const result = await generateText({
        model: IMAGE_MODEL,
        prompt: `Create a single square (1:1) image for printing on a T-shirt. Do not add borders, mockups or text unless asked. IMAGE PROMPT: ${prompt}`,
        providerOptions: {
            google: {
                responseModalities: ["IMAGE"],
                imageConfig: { aspectRatio: "1:1" },
            },
        },
    });

    const image = result.files.find((file) =>
        file.mediaType.startsWith("image/"),
    );
    if (!image) {
        throw new Error(
            `Image model ${IMAGE_MODEL} returned no image (finishReason: ${result.finishReason})`,
        );
    }
    return image.base64;
}
