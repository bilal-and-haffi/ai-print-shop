import { DisplayName } from "@/lib/printify/productsData";

/**
 * The home page's gift ideas. The prompts are as stored, options included, and
 * live here because our production image table has no row for these designs.
 */
export const examples: {
    title: string;
    targetProductType: DisplayName;
    prompt: string;
    imageSrc: string;
    imageAlt: string;
    printifyImageId: string;
}[] = [
    {
        title: "For pet people",
        targetProductType: "Mug",
        prompt: "A corgi in a spacesuit floating past the moon",
        imageSrc: "/gifts/pets.webp",
        imageAlt: "Mug printed with a corgi in a spacesuit",
        printifyImageId: "6b307269e51251deac0d70d8",
    },
    {
        title: "For birthdays",
        targetProductType: "T Shirt",
        prompt: "Transparent background. In this style: Cartoon. A cheerful grandad in a flat cap riding a giant tortoise",
        imageSrc: "/gifts/birthday.webp",
        imageAlt: "Black T-shirt printed with a grandad riding a tortoise",
        printifyImageId: "6b307271348e4a03ecb8ed61",
    },
    {
        title: "For couples",
        targetProductType: "Canvas",
        prompt: "A little terraced house with a blue door at sunset, in soft watercolour",
        imageSrc: "/gifts/home.webp",
        imageAlt: "Canvas print of a watercolour house with a blue door",
        printifyImageId: "6b307269cf3faf14a958c744",
    },
    {
        title: "For hobbyists",
        targetProductType: "Hoodie",
        prompt: "Transparent background. A bear fly fishing in a mountain river, vintage badge illustration",
        imageSrc: "/gifts/hobbies.webp",
        imageAlt: "Black hoodie printed with a bear fly fishing",
        printifyImageId: "6b307270b3ae72511dfd25a8",
    },
];

/** The design shown on every product in "What we print on". */
export const PRODUCT_RANGE_IMAGE_ID = examples[0].printifyImageId;

export const productPhotos: Record<DisplayName, string> = {
    "T Shirt": "/products/t-shirt.webp",
    Hoodie: "/products/hoodie.webp",
    Mug: "/products/mug.webp",
    "Baseball Tee": "/products/baseball-tee.webp",
    Sweatshirt: "/products/sweatshirt.webp",
    Poster: "/products/poster.webp",
    "Phone Case": "/products/phone-case.webp",
    Canvas: "/products/canvas.webp",
};

/** Earlier examples. People may have saved links to them. */
const PAST_EXAMPLES: Record<string, string> = {
    "6697fd3381c433a6e00279b3":
        "An astronaut playing on an old arcade game in space",
    "669820bf5ee4247611d8757c":
        "A small astronaut playing with fire in space, as a photograph",
    "66a58cec9c8dc8ddd562d7e9":
        "A person with a hoodie on programming on a laptop in pixel art.",
};

export const getExamplePrompt = (printifyImageId: string) =>
    examples.find((example) => example.printifyImageId === printifyImageId)
        ?.prompt ?? PAST_EXAMPLES[printifyImageId];
