import Image from "next/image";
import Link from "next/link";
import { splitPromptOptions } from "@/lib/addOptionsToPrompt";
import { examples } from "@/lib/examples";
import { buildProductHref } from "@/lib/printify/defaultProductOptions";

export function ExamplesSection({ country }: { country: string }) {
    return (
        <section
            id="examples"
            aria-labelledby="examples-title"
            className="frame border-b"
        >
            <div className="space-y-2 border-b border-line px-4 py-8 md:px-6 md:py-12">
                <h2
                    id="examples-title"
                    className="text-2xl font-semibold tracking-[-0.04em] md:text-[32px]"
                >
                    Gift ideas to start from
                </h2>
                <p className="text-muted-foreground">
                    Each one began as the sentence below it. Use the design, or
                    write your own.
                </p>
            </div>
            <ul className="cells grid-cols-2 lg:grid-cols-4">
                {examples.map((example) => (
                    <li key={example.imageSrc}>
                        <Link
                            href={buildProductHref({
                                productType: example.targetProductType,
                                country,
                                imageId: example.printifyImageId,
                            })}
                            className="group flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                        >
                            <div className="studio">
                                <Image
                                    alt={example.imageAlt}
                                    src={example.imageSrc}
                                    width={800}
                                    height={800}
                                    sizes="(min-width: 1024px) 300px, 50vw"
                                    className="aspect-square h-auto w-full object-contain mix-blend-multiply"
                                />
                            </div>
                            <div className="flex flex-1 flex-col gap-1 p-4 md:p-6">
                                <h3 className="font-medium">{example.title}</h3>
                                <p className="text-sm leading-relaxed text-muted-foreground">
                                    &ldquo;
                                    {splitPromptOptions(example.prompt).text}
                                    &rdquo;
                                </p>
                                <span className="mt-auto pt-4 text-sm font-medium underline decoration-line-strong underline-offset-4 group-hover:decoration-foreground">
                                    Use this design
                                </span>
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
