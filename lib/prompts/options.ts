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
    "Dessert",
    "Indoors",
    "Mars",
    "Outdoors",
    "Rural",
    "Space",
    "Underwater",
    "Urban",
] as const;

export type StyleOption = (typeof styleOptions)[number];
export type LocationOption = (typeof locationOptions)[number];
