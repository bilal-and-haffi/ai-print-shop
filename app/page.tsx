import { HomeHeader, HomeHero } from "@/components/HomeHero";
import { SiteFooter } from "@/components/SiteFooter";
import { ExamplesSection } from "@/components/sections/ExamplesSection";
import { ProductsSection } from "@/components/sections/ProductsSection";
import { getServerCountry } from "@/lib/country/getServerCountry";

export default async function Home({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const query = await searchParams;
    const country =
        query.country === "GB" || query.country === "US"
            ? query.country
            : await getServerCountry();
    const prompt = typeof query.prompt === "string" ? query.prompt : undefined;

    return (
        <>
            <HomeHeader />
            <main>
                <HomeHero country={country} storedPrompt={prompt} />
                <div className="mx-auto flex max-w-6xl flex-col gap-14 px-4 py-14 md:px-8 md:py-20">
                    <ExamplesSection country={country} />
                    <ProductsSection country={country} />
                </div>
            </main>
            <SiteFooter />
        </>
    );
}
