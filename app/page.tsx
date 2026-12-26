import { HomeHeader, HomeHero } from "@/components/HomeHero";
import { SiteFooter } from "@/components/SiteFooter";
import { ExamplesSection } from "@/components/sections/ExamplesSection";
import { ProductsSection } from "@/components/sections/ProductsSection";
import { getServerCountry } from "@/lib/country/getServerCountry";

export default async function Home() {
    const country = await getServerCountry();

    return (
        <>
            <HomeHeader />
            <main>
                <HomeHero country={country} />
                <div className="mx-auto flex max-w-6xl flex-col gap-14 px-4 py-14 md:px-8 md:py-20">
                    <ExamplesSection country={country} />
                    <ProductsSection country={country} />
                </div>
            </main>
            <SiteFooter />
        </>
    );
}
