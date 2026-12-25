const TRANSPARENT_PREFIX = "Transparent background. ";

/**
 * The choice is stored in the prompt, like style and location, so making a new
 * image from the same prompt keeps it. Customers can also just type it.
 */
export function wantsTransparentBackground(prompt: string): boolean {
    return /\btransparent background\b/i.test(prompt);
}

export function removeTransparentPrefix(prompt: string): string {
    return prompt.startsWith(TRANSPARENT_PREFIX)
        ? prompt.slice(TRANSPARENT_PREFIX.length)
        : prompt;
}

export function addOptionsToPrompt({
    style,
    location,
    background,
    decodedPrompt,
}: {
    style: string;
    location: string;
    background?: string;
    decodedPrompt: string;
}) {
    const backgroundString =
        background === "Transparent" &&
        !wantsTransparentBackground(decodedPrompt)
            ? TRANSPARENT_PREFIX
            : "";

    const styleString =
        style !== undefined && style !== "None"
            ? `In this style: ${style}. `
            : "";

    const locationString =
        location !== undefined && location !== "None"
            ? `In this location: ${location}. `
            : "";

    return backgroundString + styleString + locationString + decodedPrompt;
}
