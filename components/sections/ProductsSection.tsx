import {
    PRODUCT_LABELS,
    getEnabledProductsForCountry,
} from "@/lib/printify/productsData";

export function ProductsSection({ country }: { country: string }) {
    // Visitors from elsewhere can still browse the GB range.
    const products = getEnabledProductsForCountry(
        country === "US" ? "US" : "GB",
    );

    return (
        <section aria-labelledby="products-title" className="space-y-6">
            <h2
                id="products-title"
                className="text-2xl font-semibold tracking-[-0.03em] md:text-3xl"
            >
                What we print on
            </h2>
            <ul className="flex flex-wrap gap-2">
                {products.map(({ displayName }) => (
                    <li
                        key={displayName}
                        className="rounded-[14px] border border-glass-line bg-glass-fill px-4 py-2.5 text-[15px]"
                    >
                        {PRODUCT_LABELS[displayName].many}
                    </li>
                ))}
            </ul>
        </section>
    );
}
