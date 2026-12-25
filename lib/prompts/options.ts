export const styleOptions = [
    "None",
    "Anime",
    "Cartoon",
    "Futuristic",
    "Photograph",
    "Pixel Art",
] as const;

export const locationOptions = [
    "None",
    "Desert",
    "Indoors",
    "Mars",
    "Outdoors",
    "Rural",
    "Space",
    "Underwater",
    "Urban",
] as const;

export const backgroundOptions = ["Full scene", "Transparent"] as const;

export type StyleOption = (typeof styleOptions)[number];
export type LocationOption = (typeof locationOptions)[number];
export type BackgroundOption = (typeof backgroundOptions)[number];
