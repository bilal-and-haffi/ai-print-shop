import { generateImage, generateText } from "ai";
import sharp from "sharp";
import {
    removeTransparentPrefix,
    wantsTransparentBackground,
} from "@/lib/addOptionsToPrompt";
import { IMAGE_MODEL, TRANSPARENT_IMAGE_MODEL } from "@/lib/ai/models";
import { removeFrame, wantsFrame } from "./removeFrame";

const TRANSPARENT_ATTEMPTS = 2;
const MIN_TRANSPARENT_SHARE = 0.1;

/**
 * Never name a product or say the image will be printed: the model then draws
 * the product itself, e.g. a T-shirt wearing the design.
 */
export function buildImagePrompt(prompt: string): string {
    return `Create one square (1:1) artwork. The scene fills the whole canvas edge to edge, right up to all four sides. Do not add borders, frames or text unless asked. Artwork description: ${prompt}`;
}

export function buildTransparentImagePrompt(prompt: string): string {
    return `A die-cut sticker style illustration without any outline: only the main subject, complete and centred, filling most of the square. Nothing is behind or beneath the subject: no scenery, sky, ground, rocks, shadow, frame or backdrop shape, only empty transparent pixels. Ignore any setting or background in the description. Subject: ${removeTransparentPrefix(prompt)}`;
}

/** Share of pixels, 0 to 1, that are see-through. */
export async function getTransparentShare(image: Buffer): Promise<number> {
    const alpha = await sharp(image)
        .ensureAlpha()
        .extractChannel(3)
        .raw()
        .toBuffer();
    let clear = 0;
    for (const value of alpha) if (value < 16) clear++;
    return clear / alpha.length;
}

async function generateTransparentImageBase64(prompt: string): Promise<string> {
    for (let attempt = 1; attempt <= TRANSPARENT_ATTEMPTS; attempt++) {
        const { image } = await generateImage({
            model: TRANSPARENT_IMAGE_MODEL,
            prompt: buildTransparentImagePrompt(prompt),
            size: "1024x1024",
            providerOptions: {
                openai: {
                    background: "transparent",
                    output_format: "png",
                    quality: "medium",
                },
            },
        });
        const share = await getTransparentShare(
            Buffer.from(image.base64, "base64"),
        );
        console.log({ msg: "Transparent image", attempt, share });
        if (share >= MIN_TRANSPARENT_SHARE) return image.base64;
    }
    throw new Error("Image model did not return a transparent background");
}

/**
 * Generates a square print design and returns it as base64 (no data: prefix).
 */
export async function generateImageBase64(prompt: string): Promise<string> {
    if (wantsTransparentBackground(prompt)) {
        return generateTransparentImageBase64(prompt);
    }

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
    if (wantsFrame(prompt)) return image.base64;
    try {
        const picture = Buffer.from(image.base64, "base64");
        return (await removeFrame(picture)).toString("base64");
    } catch (error) {
        console.error({ msg: "Couldn't check the image for a frame", error });
        return image.base64;
    }
}
