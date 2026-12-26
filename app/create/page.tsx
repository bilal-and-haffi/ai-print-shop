import { SomethingWrongButton } from "@/components/buttons/SomethingWrongButton";
import { ImageGenerationForm } from "@/components/ImageGenerationForm";
import { getServerCountry } from "@/lib/country/getServerCountry";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";

export default async function CreatePage({
    searchParams,
}: {
    searchParams: Promise<{
        country?: CountryCode;
        prompt?: string;
    }>;
}) {
    const { country: queryCountry, prompt } = await searchParams;
    const country = queryCountry ?? ((await getServerCountry()) as CountryCode);
    console.log({ msg: "Create Page", country, prompt });

    return (
        <div className="flex w-full flex-col gap-4 md:w-2/3">
            <ImageGenerationForm
                country={country}
                previousPrompt={prompt || undefined}
            />
            <SomethingWrongButton />
        </div>
    );
}
