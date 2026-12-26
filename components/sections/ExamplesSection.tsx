import { examples } from "@/lib/examples";
import { ExampleCard } from "../ExamplesCard";

export function ExamplesSection({ country }: { country: string }) {
    return (
        <section aria-labelledby="examples-title" className="space-y-6">
            <h2
                id="examples-title"
                className="text-2xl font-semibold tracking-[-0.03em] md:text-3xl"
            >
                Made from a sentence
            </h2>
            <div className="grid gap-5 md:grid-cols-3">
                {examples.map((example) => (
                    <ExampleCard
                        key={example.imageSrc}
                        country={country}
                        {...example}
                    />
                ))}
            </div>
        </section>
    );
}
