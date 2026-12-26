import Image from "next/image";
import Link from "next/link";
import { DisplayName } from "@/lib/printify/productsData";
import { buildProductHref } from "@/lib/printify/defaultProductOptions";
import { Button } from "./ui/button";

export function ExampleCard({
    productType,
    targetProductType,
    country,
    prompt,
    imageSrc,
    imageAlt,
    printifyImageId,
}: {
    productType: string;
    targetProductType: DisplayName;
    country: string;
    prompt: string;
    imageSrc: string;
    imageAlt: string;
    printifyImageId: string;
}) {
    return (
        <article className="flex flex-col overflow-hidden rounded-[28px] border border-glass-line bg-card">
            <div className="glass-stage-card">
                <Image
                    alt={imageAlt}
                    src={imageSrc}
                    width={1200}
                    height={1200}
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="h-auto w-full mix-blend-multiply"
                />
            </div>
            <div className="flex flex-1 flex-col gap-4 p-[18px]">
                <div className="space-y-1">
                    <h3 className="text-lg font-semibold">{productType}</h3>
                    <p className="text-sm text-muted-foreground">
                        &ldquo;{prompt}&rdquo;
                    </p>
                </div>
                <Button
                    asChild
                    variant="secondary"
                    className="mt-auto h-12 w-full"
                >
                    <Link
                        href={buildProductHref({
                            productType: targetProductType,
                            country,
                            imageId: printifyImageId,
                        })}
                    >
                        Browse products with this image
                    </Link>
                </Button>
            </div>
        </article>
    );
}
