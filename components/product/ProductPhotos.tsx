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

/** Fills its parent. Every slide has its own background, so the blend survives
 *  the carousel's transforms. */
export function ProductPhotos({
    images,
    position,
}: {
    images: ProductImage[];
    /** Side of the product the design is on: that photo is shown first. */
    position: string;
}) {
    const [api, setApi] = useState<CarouselApi>();

    useEffect(() => {
        const index = images.findIndex((image) => image.position === position);
        api?.scrollTo(Math.max(0, index), true);
    }, [api, images, position]);

    if (images.length === 0) {
        return (
            <div className={"studio absolute inset-0"}>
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
                            className="studio relative h-full overflow-hidden"
                        >
                            <ProductPhoto
                                src={image.src}
                                priority={index === 0}
                            />
                        </div>
                    </CarouselItem>
                ))}
            </CarouselContent>
            <CarouselPrevious className="left-4 hidden h-11 w-11 border-0 bg-transparent text-[#14181c] hover:bg-black/5 hover:text-[#14181c] split:inline-flex" />
            <CarouselNext className="right-4 hidden h-11 w-11 border-0 bg-transparent text-[#14181c] hover:bg-black/5 hover:text-[#14181c] split:inline-flex" />
        </Carousel>
    );
}

function PhotoBox({
    children,
    inset = false,
}: {
    children: React.ReactNode;
    /** Photos shown as they are keep clear of the edges and buttons. */
    inset?: boolean;
}) {
    return (
        <div
            className={cn(
                "absolute flex items-center justify-center split:inset-x-16 split:bottom-6 split:top-6",
                inset
                    ? "inset-x-4 bottom-9 top-16"
                    : "-inset-x-[25px] bottom-5 top-9",
            )}
        >
            {children}
        </div>
    );
}

function PhotoMessage({ children }: { children: React.ReactNode }) {
    return <p className="mx-12 text-sm text-[#14181c]">{children}</p>;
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
                <div className="absolute h-8 w-8 animate-spin rounded-full border-2 border-black/10 border-t-black/50" />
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
                    state === "plain" && "rounded-2xl",
                )}
            />
        </PhotoBox>
    );
}
