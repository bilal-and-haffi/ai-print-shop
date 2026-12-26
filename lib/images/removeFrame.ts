import sharp from "sharp";

/** How far a pixel may be from the frame's colour and still count as frame. */
const TOLERANCE = 18;
/** Share of a line that must be frame colour. The rest is noise or faint marks. */
const FRAME_LINE = 0.9;
/** A frame is never wider than this share of the picture. */
const MAX_FRAME = 0.25;
/** Share of the picture's own edge that must differ from the frame. */
const FILLED_EDGE = 0.6;
/** Also cuts the soft edge between the frame and the picture. */
const INSET = 0.004;
const NEARLY_SQUARE = 0.75;

type Box = { left: number; top: number; right: number; bottom: number };

/**
 * The image model sometimes puts a plain frame around a scene, although it is
 * told not to. Cuts that off and returns the same size as before. A subject on
 * a plain background has no straight, filled edges, so it is left alone.
 */
export async function removeFrame(image: Buffer): Promise<Buffer> {
    const { data, info } = await sharp(image)
        .flatten({ background: "#fff" })
        .toColourspace("srgb")
        .raw()
        .toBuffer({ resolveWithObject: true });
    const { width, height, channels } = info;

    const colour = [0, 1, 2].map((c) => data[Math.min(c, channels - 1)]);
    const isFrame = (x: number, y: number) => {
        const i = (y * width + x) * channels;
        return colour.every(
            (value, c) =>
                Math.abs(data[i + Math.min(c, channels - 1)] - value) <=
                TOLERANCE,
        );
    };
    /** Share of frame-coloured pixels on one row or column, between limits. */
    const share = (row: boolean, at: number, from: number, to: number) => {
        let count = 0;
        for (let i = from; i < to; i++) {
            if (row ? isFrame(i, at) : isFrame(at, i)) count++;
        }
        return count / (to - from);
    };

    const box: Box = { left: 0, top: 0, right: width - 1, bottom: height - 1 };
    const plainRow = (y: number) => share(true, y, 0, width) >= FRAME_LINE;
    const plainColumn = (x: number) =>
        share(false, x, box.top, box.bottom + 1) >= FRAME_LINE;
    while (box.top < height / 2 && plainRow(box.top)) box.top++;
    while (box.bottom > height / 2 && plainRow(box.bottom)) box.bottom--;
    while (box.left < width / 2 && plainColumn(box.left)) box.left++;
    while (box.right > width / 2 && plainColumn(box.right)) box.right--;

    const sides = [
        { size: box.top / height, row: true, at: box.top, step: 1 },
        {
            size: (height - 1 - box.bottom) / height,
            row: true,
            at: box.bottom,
            step: -1,
        },
        { size: box.left / width, row: false, at: box.left, step: 1 },
        {
            size: (width - 1 - box.right) / width,
            row: false,
            at: box.right,
            step: -1,
        },
    ].filter(({ size }) => size > 0);
    if (sides.length === 0) return image;

    const inset = Math.max(1, Math.ceil(Math.min(width, height) * INSET));
    const isRealFrame = sides.every(({ size, row, at, step }) => {
        const [from, to] = row
            ? [box.left, box.right + 1]
            : [box.top, box.bottom + 1];
        return (
            size <= MAX_FRAME &&
            1 - share(row, at + step * inset, from, to) >= FILLED_EDGE
        );
    });
    if (!isRealFrame) return image;

    const left = box.left > 0 ? box.left + inset : 0;
    const top = box.top > 0 ? box.top + inset : 0;
    const right = box.right < width - 1 ? box.right - inset : width - 1;
    const bottom = box.bottom < height - 1 ? box.bottom - inset : height - 1;
    const cut = {
        left,
        top,
        width: right - left + 1,
        height: bottom - top + 1,
    };
    const ratio =
        Math.min(cut.width, cut.height) / Math.max(cut.width, cut.height);

    const picture = sharp(image).extract(cut);
    // Close to square: fill the original size. Otherwise keep the whole scene.
    return ratio >= NEARLY_SQUARE
        ? picture.resize(width, height, { fit: "cover" }).png().toBuffer()
        : picture.png().toBuffer();
}

/** People can ask for a frame. Then it stays. */
export function wantsFrame(prompt: string): boolean {
    return /\b(border|frame|framed|polaroid|passe-?partout)s?\b/i.test(prompt);
}
