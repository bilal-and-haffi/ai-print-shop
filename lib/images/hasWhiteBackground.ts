const SIZE = 32;
const NEARLY_WHITE = 247;
const REQUIRED_SHARE = 0.9;

/**
 * True when the top and side edges of a square RGBA picture are white. The
 * bottom is left out: people in mockups are cropped there.
 */
export function hasWhiteEdges(
    rgba: Uint8ClampedArray | number[],
    size: number,
): boolean {
    let edge = 0;
    let white = 0;
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (y !== 0 && x !== 0 && x !== size - 1) continue;
            const i = (y * size + x) * 4;
            edge++;
            if (Math.min(rgba[i], rgba[i + 1], rgba[i + 2]) >= NEARLY_WHITE) {
                white++;
            }
        }
    }
    return edge > 0 && white / edge >= REQUIRED_SHARE;
}

/**
 * Whether a loaded photo has a white background, or undefined when the browser
 * won't let us read its pixels (it came from another site without CORS).
 */
export function hasWhiteBackground(
    image: HTMLImageElement,
): boolean | undefined {
    try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = SIZE;
        const context = canvas.getContext("2d");
        if (!context) return undefined;
        context.fillStyle = "#fff"; // transparent pixels count as white
        context.fillRect(0, 0, SIZE, SIZE);
        context.drawImage(image, 0, 0, SIZE, SIZE);
        return hasWhiteEdges(context.getImageData(0, 0, SIZE, SIZE).data, SIZE);
    } catch {
        return undefined;
    }
}
