import { DisplayName } from "@/lib/printify/productsData";

/**
 * Homepage example designs. Their images live in Printify but have no row in
 * our image table, so the prompt here is the only record of it.
 */
export const examples: {
    productType: string;
    targetProductType: DisplayName;
    prompt: string;
    imageSrc: string;
    imageAlt: string;
    printifyImageId: string;
}[] = [
    {
        productType: "Hoodies",
        targetProductType: "Hoodie",
        prompt: "An astronaut playing on an old arcade game in space",
        imageSrc: "/astronaut-playing-arcade-hoodie.jpeg",
        imageAlt:
            "A hoodie with a printed image of: An astronaut playing on an old arcade game in space.",
        printifyImageId: "6697fd3381c433a6e00279b3",
    },
    {
        productType: "Mugs",
        targetProductType: "Mug",
        prompt: "A small astronaut playing with fire in space, as a photograph",
        imageSrc:
            "/in-this-style-photograph-in-this-location-space-a-child-playing-with-fire-on-a-white-background-2.jpg",
        imageAlt:
            "A mug printed with a small astronaut playing with fire in space",
        printifyImageId: "669820bf5ee4247611d8757c",
    },
    {
        productType: "Many colours and sizes",
        targetProductType: "T Shirt",
        prompt: "A person with a hoodie on programming on a laptop in pixel art.",
        imageSrc:
            "/in-this-style-pixel-art-in-this-location-indoors-a-person-coding-on-his-laptop-with-his-hoodie-up.jpg",
        imageAlt:
            "A t shirt with a printed image of: A person with a hoodie on programming on a laptop in pixel art.",
        printifyImageId: "66a58cec9c8dc8ddd562d7e9",
    },
];

export const getExamplePrompt = (printifyImageId: string) =>
    examples.find((example) => example.printifyImageId === printifyImageId)
        ?.prompt;
