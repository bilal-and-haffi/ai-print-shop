import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const linkClass =
    "flex min-h-11 min-w-11 items-center text-[15px] hover:text-white";

/** Sits on top of the hero, so it has no background of its own. */
export function HomeHeader() {
    return (
        <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 pt-2 split:px-8 split:pt-4">
            <Link href="/" className={`${linkClass} font-bold`}>
                AI Print Shop
            </Link>
            <Link
                href="/support"
                className={`${linkClass} justify-end font-semibold`}
            >
                Help
            </Link>
        </header>
    );
}

export function HomeHero({ country }: { country: string }) {
    return (
        <section className="glass-hero relative flex min-h-svh flex-col overflow-hidden split:block">
            {/* Takes the room the panel leaves, so the print is never hidden. */}
            <div className="relative -mx-[45px] -mb-6 mt-[84px] min-h-[260px] flex-1 split:absolute split:inset-y-0 split:left-0 split:right-[440px] split:mx-0 split:mb-0 split:mt-16 split:lg:right-[520px]">
                <Image
                    src="/hero-hoodie.webp"
                    alt="Man wearing a black hoodie printed with an astronaut at an arcade machine"
                    fill
                    priority
                    sizes="(min-width: 768px) 60vw, 480px"
                    className="object-contain object-bottom"
                />
            </div>

            <div className="relative px-3 pb-5 split:flex split:min-h-svh split:items-center split:justify-end split:px-8 split:py-20">
                <Form
                    action="/create"
                    className="glass-panel mx-auto flex max-w-[560px] flex-col gap-4 px-[18px] pb-[18px] pt-[22px] split:mx-0 split:w-[400px] split:p-7 split:lg:w-[460px]"
                >
                    <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.035em] split:lg:text-[44px]">
                        Say it once.
                        <br />
                        Wear it for years.
                    </h1>
                    <input type="hidden" name="country" value={country} />
                    <label htmlFor="prompt" className="sr-only">
                        Your idea
                    </label>
                    <input
                        id="prompt"
                        name="prompt"
                        placeholder="An astronaut at an old arcade"
                        autoComplete="off"
                        enterKeyHint="go"
                        className="h-[54px] w-full rounded-2xl border border-glass-line-strong bg-glass-fill px-4 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <Button
                        type="submit"
                        className="h-[54px] rounded-2xl text-base font-bold"
                    >
                        Make my design
                    </Button>
                    <p className="text-center text-sm text-muted-foreground">
                        Free to design. Delivery included.
                    </p>
                </Form>
            </div>
        </section>
    );
}
