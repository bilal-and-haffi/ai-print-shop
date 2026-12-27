import Image from "next/image";
import { DesignForm } from "./DesignForm";

export function HomeHero({
    country,
    storedPrompt,
}: {
    country: string;
    storedPrompt?: string;
}) {
    return (
        <section className="frame grid border-b lg:grid-cols-2">
            <div className="flex flex-col justify-center gap-7 px-4 py-10 md:py-20 md:pl-6 md:pr-12 lg:py-28">
                <div className="space-y-4">
                    <h1 className="text-balance text-[44px] font-semibold leading-[1] tracking-[-0.055em] md:text-[64px]">
                        Turn an idea into a gift.
                    </h1>
                    <p className="max-w-[44ch] text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
                        Describe it and AI creates the design. We print it on
                        clothing, mugs and wall art, then deliver it.
                    </p>
                </div>
                <DesignForm country={country} storedPrompt={storedPrompt} />
            </div>
            <figure className="studio relative flex min-h-[420px] items-end justify-center overflow-hidden border-t border-line lg:min-h-[640px] lg:border-l lg:border-t-0">
                <Image
                    src="/hero-hoodie.webp"
                    alt="Man wearing a black hoodie printed with an astronaut at an arcade machine"
                    fill
                    priority
                    sizes="(min-width: 1024px) 600px, 100vw"
                    className="object-contain object-bottom pt-8"
                />
                <figcaption className="absolute bottom-4 left-4 rounded-md bg-black px-3 py-2 text-[13px] text-white">
                    &ldquo;An astronaut at an old arcade&rdquo;
                </figcaption>
            </figure>
        </section>
    );
}
