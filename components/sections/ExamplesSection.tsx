import { examples } from "@/lib/examples";
import { ExampleCard } from "../ExamplesCard";

export function ExamplesSection({ country }: { country: string }) {
    return (
        <div className="flex flex-col gap-8 2xl:flex-row">
            {examples.map(
                ({
                    productType,
                    targetProductType,
                    prompt,
                    imageSrc,
                    imageAlt,
                    printifyImageId,
                }) => (
                    <ExampleCard
                        productType={productType}
                        targetProductType={targetProductType}
                        country={country}
                        prompt={prompt}
                        imageSrc={imageSrc}
                        imageAlt={imageAlt}
                        key={imageSrc}
                        printifyImageId={printifyImageId}
                    />
                ),
            )}
        </div>
    );
}
