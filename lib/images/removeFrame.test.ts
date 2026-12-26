import sharp from "sharp";
import { removeFrame, wantsFrame } from "./removeFrame";

const SIZE = 256;

/** A noisy, dark scene, like a real picture. */
function scene(width: number, height: number) {
    const data = Buffer.alloc(width * height * 3);
    for (let i = 0; i < data.length; i++) data[i] = (i * 7919) % 160;
    return sharp(data, { raw: { width, height, channels: 3 } })
        .png()
        .toBuffer();
}

async function onCanvas(input: Buffer, left: number, top: number, bg: string) {
    return sharp({
        create: { width: SIZE, height: SIZE, channels: 3, background: bg },
    })
        .composite([{ input, left, top }])
        .png()
        .toBuffer();
}

async function corner(image: Buffer) {
    const { data, info } = await sharp(image)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
    return { max: Math.max(data[0], data[1], data[2]), info };
}

describe("removeFrame", () => {
    it.each(["#ffffff", "#f7f4ee"])("cuts off a %s frame", async (colour) => {
        const framed = await onCanvas(await scene(212, 216), 22, 20, colour);
        const { max, info } = await corner(await removeFrame(framed));
        expect(max).toBeLessThan(200);
        expect([info.width, info.height]).toEqual([SIZE, SIZE]);
    });

    it("survives JPEG noise", async () => {
        const framed = await onCanvas(await scene(212, 216), 22, 20, "#fff");
        const jpeg = await sharp(framed).jpeg({ quality: 80 }).toBuffer();
        expect((await corner(await removeFrame(jpeg))).max).toBeLessThan(200);
    });

    it("leaves a picture that already fills the canvas", async () => {
        const full = await scene(SIZE, SIZE);
        expect(await removeFrame(full)).toBe(full);
    });

    it("leaves a subject on a plain background", async () => {
        const circle = Buffer.from(
            '<svg width="180" height="180"><circle cx="90" cy="90" r="90" fill="#c22"/></svg>',
        );
        const subject = await onCanvas(circle, 38, 38, "#fff");
        expect(await removeFrame(subject)).toBe(subject);
    });

    it("leaves a small picture in the middle, which is no frame", async () => {
        const small = await onCanvas(await scene(80, 80), 88, 88, "#fff");
        expect(await removeFrame(small)).toBe(small);
    });

    it("keeps all of a wide scene between two bars", async () => {
        const wide = await onCanvas(await scene(SIZE, 160), 0, 48, "#000");
        const { info } = await corner(await removeFrame(wide));
        expect(info.width).toBe(SIZE);
        expect(info.height).toBeLessThan(165);
    });
});

describe("wantsFrame", () => {
    it("knows when someone asks for one", () => {
        expect(wantsFrame("a fox in a gold picture frame")).toBe(true);
        expect(wantsFrame("a fox with a white border")).toBe(true);
        expect(wantsFrame("an astronaut at an old arcade")).toBe(false);
    });
});
