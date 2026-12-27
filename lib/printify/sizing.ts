import { DisplayName } from "./productsData";

/** To fit chest, in inches. Gildan's sizes for the 64000, 18000 and 18500. */
export const CHEST_SIZES = [
    { size: "S", inches: "34 to 36", cm: "86 to 91" },
    { size: "M", inches: "38 to 40", cm: "97 to 102" },
    { size: "L", inches: "42 to 44", cm: "107 to 112" },
    { size: "XL", inches: "46 to 48", cm: "117 to 122" },
    { size: "2XL", inches: "50 to 52", cm: "127 to 132" },
];

/** Only products whose maker's specification we have checked. */
export const FABRICS: Partial<Record<DisplayName, string>> = {
    "T Shirt":
        "Gildan Softstyle unisex T-shirt. Plain colours are 100% cotton. Heather and grey colours are a cotton and polyester blend.",
    Hoodie: "Gildan Heavy Blend unisex hoodie. 50% cotton, 50% polyester.",
    Sweatshirt:
        "Gildan Heavy Blend unisex sweatshirt. 50% cotton, 50% polyester.",
};
