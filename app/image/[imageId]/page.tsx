import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { selectAllFromImageWhereImageIdOrRemovedBackgroundImageIdEquals } from "@/db/image";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";
import { Button } from "@/components/ui/button";
import { ImageWithLoadingAndError } from "@/components/ImageWithLoadingAndError";
import { RegenerateImageButton } from "@/components/RegenerateImageButton";

export default async function ImagePage({
    params,
    searchParams,
}: {
    params: Promise<{ imageId: string }>;
    searchParams: Promise<{
        style?: string;
        location?: string;
        country?: CountryCode;
    }>;
}) {
    const { imageId } = await params;
    const { country } = await searchParams;
    const resolvedCountry: CountryCode = country === "US" ? "US" : "GB";

    const image =
        await selectAllFromImageWhereImageIdOrRemovedBackgroundImageIdEquals(
            imageId,
        );

    if (!image) {
        notFound();
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex w-full items-center justify-between">
                <Link
                    href={`/create?country=${resolvedCountry}&prompt=${encodeURIComponent(image.prompt)}`}
                >
                    <Button data-testid="Go back" variant={"outline"}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <span>Your image :)</span>
                <RegenerateImageButton
                    prompt={image.prompt}
                    country={resolvedCountry}
                />
            </div>
            <div>
                <ImageWithLoadingAndError
                    src={image.printifyImageUrl}
                    width={500}
                    height={500}
                />
            </div>
            <div>
                <Link
                    href={`/product/T%20Shirt?country=${resolvedCountry}&imageId=${image.printifyImageId}&size=L&color=Black`}
                    className="w-full"
                >
                    <Button className="w-full">Continue</Button>
                </Link>
            </div>
        </div>
    );
}
