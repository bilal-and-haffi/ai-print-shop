import { generateText } from "ai";
import { IMAGE_MODEL } from "@/lib/ai/models";

/**
 * Never name a product or say the image will be printed: the model then draws
 * the product itself, e.g. a T-shirt wearing the design.
 */
export function buildImagePrompt(prompt: string): string {
    return `Create one square (1:1) artwork. The scene fills the whole canvas edge to edge, right up to all four sides. Do not add borders, frames or text unless asked. Artwork description: ${prompt}`;
}

/**
 * Generates a square print design and returns it as base64 (no data: prefix).
 */
export async function generateImageBase64(prompt: string): Promise<string> {
    console.log("Generating image", { model: IMAGE_MODEL, prompt });

    const result = await generateText({
        model: IMAGE_MODEL,
        prompt: buildImagePrompt(prompt),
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
