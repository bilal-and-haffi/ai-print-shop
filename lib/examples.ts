import { buildProductHref } from "@/lib/printify/defaultProductOptions";
import { DisplayName } from "@/lib/printify/productsData";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";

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

/**
 * "From" prices are read from products made with this design, because those
 * already exist for every product in GB and US.
 */
export const PRODUCT_RANGE_IMAGE_ID = examples[0].printifyImageId;

/**
 * "What we print on": a different design for each product. The options are the
 * ones in the photo, so the page opens on what was tapped. `us` is for a colour
 * the US printer doesn't have.
 */
type Shown = { photo: string; options?: Record<string, string> };
export const productRange: Record<
    DisplayName,
    Shown & { prompt: string; printifyImageId: string; us?: Shown }
> = {
    "T Shirt": {
        prompt: "Transparent background. A hot air balloon with seventies stripes in orange, teal and cream, retro screen print",
        photo: "/products/t-shirt.webp",
        printifyImageId: "6b311ad26dca1c7e28efdc9c",
        options: { color: "Navy" },
    },
    Hoodie: {
        prompt: "Transparent background. A stag with wildflowers growing in its antlers, fine cream line drawing",
        photo: "/products/hoodie.webp",
        printifyImageId: "6b3119f9582dc120362e7c26",
        options: { color: "Forest Green" },
    },
    Mug: {
        prompt: "Transparent background. A grumpy ginger cat in a dressing gown holding a cup of tea, cartoon",
        photo: "/products/mug.webp",
        printifyImageId: "6b3119f88be457136455ec58",
        options: { color: "Red" },
    },
    "Baseball Tee": {
        prompt: "Transparent background. A dinosaur swinging a baseball bat, vintage comic book art",
        photo: "/products/baseball-tee.webp",
        printifyImageId: "6b3119f8ea51abe5f245d8e8",
    },
    Sweatshirt: {
        prompt: "Transparent background. A sleeping fox made of autumn leaves and berries, botanical illustration",
        photo: "/products/sweatshirt.webp",
        printifyImageId: "6b3119f9ed72b527d8429e90",
        options: { color: "Sand" },
        us: {
            photo: "/products/sweatshirt-us.webp",
            options: { color: "Black" },
        },
    },
    Poster: {
        prompt: "Two red-crowned cranes flying over misty pine hills at dawn, Japanese woodblock print",
        photo: "/products/poster.webp",
        printifyImageId: "6b311acded72b527d8429ee8",
        options: { size: '8" x 8"', scale: "1" },
    },
    "Phone Case": {
        prompt: "Transparent background. A branch of ripe lemons with leaves and blossom, bold flat colours",
        photo: "/products/phone-case.webp",
        printifyImageId: "6b3119fa594a72ea6e9812ef",
    },
    Canvas: {
        prompt: "Snowy mountains above a still lake at sunrise, thick oil paint",
        photo: "/products/canvas.webp",
        printifyImageId: "6b3119f2eb6c052260d2c8a2",
    },
};

/** What a visitor from this country sees for a product, and its link. */
export function getRangeItem(productType: DisplayName, country: CountryCode) {
    const { printifyImageId, us, ...item } = productRange[productType];
    const { photo, options } = country === "US" && us ? us : item;
    return {
        photo,
        href: buildProductHref({
            productType,
            country,
            imageId: printifyImageId,
            options,
        }),
    };
}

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
    [...examples, ...Object.values(productRange)].find(
        (design) => design.printifyImageId === printifyImageId,
    )?.prompt ?? PAST_EXAMPLES[printifyImageId];
