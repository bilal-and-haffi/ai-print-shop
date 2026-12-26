"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
    Carousel,
    CarouselApi,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious,
} from "@/components/ui/carousel";
import { ProductImage } from "@/interfaces/PrintifyTypes";
import { hasWhiteBackground } from "@/lib/images/hasWhiteBackground";
import { cn } from "@/lib/utils";

/** Fills its parent. Every slide has its own blue, so the blend survives the
 *  carousel's transforms. */
export function ProductPhotos({
    images,
    position,
    pale,
}: {
    images: ProductImage[];
    /** Side of the product the design is on: that photo is shown first. */
    position: string;
    pale: boolean;
}) {
    const [api, setApi] = useState<CarouselApi>();

    useEffect(() => {
        const index = images.findIndex((image) => image.position === position);
        api?.scrollTo(Math.max(0, index), true);
    }, [api, images, position]);

    const stage = cn("glass-stage", pale && "glass-stage-pale");

    if (images.length === 0) {
        return (
            <div className={cn("absolute inset-0", stage)}>
                <PhotoBox>
                    <PhotoMessage>Product not available</PhotoMessage>
                </PhotoBox>
            </div>
        );
    }

    return (
        <Carousel
            setApi={setApi}
            aria-label="Product photos"
            className="absolute inset-0 [&>div]:h-full"
        >
            <CarouselContent className="ml-0 h-full">
                {images.map((image, index) => (
                    <CarouselItem key={image.src} className="h-full pl-0">
                        <div
                            data-testid="photo-stage"
                            className={cn(
                                "relative h-full overflow-hidden",
                                stage,
                            )}
                        >
                            <ProductPhoto
                                src={image.src}
                                priority={index === 0}
                            />
                        </div>
                    </CarouselItem>
                ))}
            </CarouselContent>
            <CarouselPrevious className="glass-panel-solid left-6 hidden h-11 w-11 rounded-full bg-glass-solid split:inline-flex" />
            <CarouselNext className="glass-panel-solid right-[440px] hidden h-11 w-11 rounded-full bg-glass-solid split:inline-flex split:lg:right-[480px]" />
        </Carousel>
    );
}

/** The room left between the top buttons and the panel (--panel-height). */
function PhotoBox({
    children,
    inset = false,
}: {
    children: React.ReactNode;
    inset?: boolean;
}) {
    return (
        <div
            className={cn(
                "absolute bottom-[calc(var(--panel-height,344px)+2px)] top-[58px] flex items-center justify-center split:bottom-6 split:left-20 split:right-[480px] split:top-6 split:lg:right-[540px]",
                inset
                    ? "inset-x-4 bottom-[calc(var(--panel-height,344px)+32px)] top-[72px]"
                    : "-inset-x-[25px]",
            )}
        >
            {children}
        </div>
    );
}

function PhotoMessage({ children }: { children: React.ReactNode }) {
    return (
        <p className="glass-panel-solid mx-12 px-5 py-3 text-sm">{children}</p>
    );
}

function ProductPhoto({ src, priority }: { src: string; priority: boolean }) {
    // CORS lets us read the pixels. Without it the photo still loads, unread.
    const [cors, setCors] = useState(true);
    const [state, setState] = useState<
        "loading" | "blended" | "plain" | "failed"
    >("loading");

    if (state === "failed") {
        return (
            <PhotoBox>
                <PhotoMessage>This photo didn&apos;t load</PhotoMessage>
            </PhotoBox>
        );
    }

    return (
        <PhotoBox inset={state === "plain"}>
            {state === "loading" && (
                <div className="absolute h-10 w-10 animate-spin rounded-full border-4 border-white/50 border-t-primary-foreground" />
            )}
            <Image
                key={String(cors)}
                src={src}
                alt="Product Image"
                width={1200}
                height={1200}
                crossOrigin={cors ? "anonymous" : undefined}
                priority={priority}
                loading={priority ? undefined : "eager"}
                unoptimized
                draggable={false}
                data-background={state}
                onLoad={(event) =>
                    setState(
                        hasWhiteBackground(event.currentTarget)
                            ? "blended"
                            : "plain",
                    )
                }
                onError={() => {
                    if (cors) {
                        setCors(false);
                        return;
                    }
                    console.error({ msg: "Image loading error", src });
                    setState("failed");
                }}
                className={cn(
                    "h-auto max-h-full w-auto max-w-full",
                    state === "loading" && "invisible",
                    state === "blended" && "mix-blend-multiply",
                    state === "plain" && "rounded-3xl",
                )}
            />
        </PhotoBox>
    );
}
