/** Close matches for Printify's colour names, used when it sends no hex code. */
const HEX_BY_NAME: Record<string, string> = {
    "antique cherry red": "#971b2f",
    "antique irish green": "#00843d",
    "antique jade dome": "#006269",
    "antique orange": "#b33d26",
    "antique sapphire": "#006a8e",
    ash: "#d9d9d6",
    azalea: "#dd74a1",
    black: "#17181a",
    blackberry: "#221c35",
    blue: "#2456a6",
    "cardinal red": "#8a1538",
    "carolina blue": "#7ba4db",
    charcoal: "#54565a",
    cobalt: "#171c8f",
    cornsilk: "#f0ec74",
    daisy: "#fed141",
    "dark chocolate": "#382f2d",
    "dark heather": "#425563",
    "forest green": "#273b33",
    gold: "#eead1a",
    "graphite heather": "#707372",
    green: "#2f7d4a",
    grey: "#8f9296",
    "heather grey": "#9ea2a2",
    "heather sapphire": "#0076a8",
    heliconia: "#db3e79",
    "indigo blue": "#486d87",
    "irish green": "#00a74a",
    kiwi: "#89a84f",
    "light blue": "#a4c8e1",
    "light pink": "#e4c6d4",
    lilac: "#563d82",
    lime: "#92bf55",
    maroon: "#5b2b42",
    midnight: "#005670",
    "military green": "#5e7461",
    "mint green": "#a0cfa8",
    natural: "#e7ceb5",
    navy: "#262c45",
    "old gold": "#c89211",
    orange: "#f4633a",
    pink: "#e58fb1",
    purple: "#464e7e",
    red: "#d50032",
    royal: "#224d8f",
    russet: "#512f2e",
    sand: "#cabfad",
    sapphire: "#0077b5",
    sky: "#71c5e8",
    "sport grey": "#97999b",
    sunset: "#dc6b2f",
    tweed: "#4b4f54",
    violet: "#8094dd",
    white: "#f4f5f7",
    yellow: "#f3d03e",
};

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * Hex codes for a colour, or [] when it is unknown. Two-tone products such as
 * "Black/ White" return two.
 */
export function getSwatch(name: string, hexCodes?: string[]): string[] {
    const known = hexCodes?.filter((code) => HEX.test(code)) ?? [];
    if (known.length > 0) return known.slice(0, 2);

    const named = name
        .split("/")
        .map((part) => HEX_BY_NAME[part.trim().toLowerCase()]);
    return named.every(Boolean) ? named.slice(0, 2) : [];
}

/** True when any part is so light that a blue background would tint it. */
export function isLightSwatch(swatch: string[]): boolean {
    return swatch.some((hex) => {
        const [r, g, b] = [1, 3, 5].map((i) =>
            parseInt(hex.slice(i, i + 2), 16),
        );
        return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.72;
    });
}
