import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { PRODUCT_RANGE_IMAGE_ID, productPhotos } from "@/lib/examples";
import { getFromPrice } from "@/lib/pricing/getFromPrice";
import { buildProductHref } from "@/lib/printify/defaultProductOptions";
import {
    DisplayName,
    PRODUCT_LABELS,
    getEnabledProductsForCountry,
} from "@/lib/printify/productsData";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";

export function ProductsSection({ country }: { country: string }) {
    // Visitors from elsewhere can still browse the GB range.
    const shopCountry: CountryCode = country === "US" ? "US" : "GB";
    const products = getEnabledProductsForCountry(shopCountry);

    return (
        <section
            id="products"
            aria-labelledby="products-title"
            className="frame border-b"
        >
            <div className="space-y-2 border-b border-line px-4 py-8 md:px-6 md:py-12">
                <h2
                    id="products-title"
                    className="text-2xl font-semibold tracking-[-0.04em] md:text-[32px]"
                >
                    What we print on
                </h2>
                <p className="text-muted-foreground">
                    One design works on everything. Prices include delivery.
                </p>
            </div>
            <ul className="cells grid-cols-2 md:grid-cols-4">
                {products.map(({ displayName }) => (
                    <li key={displayName}>
                        <Link
                            href={buildProductHref({
                                productType: displayName,
                                country: shopCountry,
                                imageId: PRODUCT_RANGE_IMAGE_ID,
                            })}
                            className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                        >
                            <div className="studio">
                                <Image
                                    alt=""
                                    src={productPhotos[displayName]}
                                    width={800}
                                    height={800}
                                    sizes="(min-width: 768px) 300px, 50vw"
                                    className="aspect-square h-auto w-full object-contain mix-blend-multiply"
                                />
                            </div>
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 p-4 md:px-6">
                                <h3 className="text-[15px] font-medium group-hover:underline group-hover:underline-offset-4">
                                    {PRODUCT_LABELS[displayName].many}
                                </h3>
                                <Suspense>
                                    <FromPrice
                                        productType={displayName}
                                        country={shopCountry}
                                    />
                                </Suspense>
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

async function FromPrice(props: {
    productType: DisplayName;
    country: CountryCode;
}) {
    const price = await getFromPrice(props);
    if (!price) return null;
    return (
        <span className="text-sm tabular-nums text-muted-foreground">
            from {props.country === "US" ? "$" : "£"}
            {price}
        </span>
    );
}
