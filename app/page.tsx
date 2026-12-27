import { HomeHero } from "@/components/HomeHero";
import { Promises } from "@/components/Promises";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ExamplesSection } from "@/components/sections/ExamplesSection";
import { HowItWorks } from "@/components/sections/HowItWorks";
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
            <SiteHeader />
            <main>
                <HomeHero country={country} storedPrompt={prompt} />
                <ExamplesSection country={country} />
                <HowItWorks />
                <ProductsSection country={country} />
                <Promises />
            </main>
            <SiteFooter />
        </>
    );
}
