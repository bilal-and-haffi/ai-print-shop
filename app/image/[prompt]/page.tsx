import { postUrlImageToPrintify } from "@/lib/printify/postImageToPrintify";
import { postBase64ImageToPrintify } from "@/lib/printify/postBase64ImageToPrintify";
import { addToImageTable } from "@/db/image";
import { generateImageBase64 } from "@/lib/images/generateImage";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";
import { addOptionsToPrompt } from "@/lib/addOptionsToPrompt";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft, RefreshCw } from "lucide-react";
import { ImageWithLoadingAndError } from "@/components/ImageWithLoadingAndError";
import { PrintifyImageResponse } from "@/interfaces/PrintifyTypes";

export const maxDuration = 60;

const TEST_IMAGE_URL =
    "https://cdn.pixabay.com/photo/2014/06/03/19/38/test-361512_640.jpg";

async function createPrintifyImage(
    prompt: string,
    isTestPrompt: boolean,
): Promise<PrintifyImageResponse> {
    if (isTestPrompt) {
        console.log("Test prompt detected. Using test image (saving costs).");
        return postUrlImageToPrintify(TEST_IMAGE_URL, "testImage.jpg");
    }
    const base64 = await generateImageBase64(prompt);
    return postBase64ImageToPrintify(base64, "generatedImage.png");
}

export default async function GenerateImagePage(params: {
    params: Promise<{ prompt: string }>;
    searchParams: Promise<{
        style: string;
        location: string;
        country: CountryCode;
    }>;
}) {
    const { prompt: encodedPrompt } = await params.params;
    const { style, location, country } = await params.searchParams;
    const decodedPrompt = decodeURIComponent(encodedPrompt);
    console.log({ msg: "Image Page", decodedPrompt, style, location, country });

    if (!encodedPrompt) {
        console.error("Text is required", { decodedPrompt });
        return <div>Text is required</div>;
    }

    if (!country) {
        console.error({ country, msg: "No country, GenerateImagePage" });
    }

    const concatenatedPrompt = addOptionsToPrompt({
        style,
        location,
        decodedPrompt,
    });

    let printifyImage: PrintifyImageResponse;
    try {
        printifyImage = await createPrintifyImage(
            concatenatedPrompt,
            decodedPrompt === "test prompt",
        );
    } catch (error) {
        console.error({ msg: "Image generation failed", error });
        return (
            <div className="flex flex-col gap-4">
                <h1 className="text-xl">
                    Sorry, we couldn&apos;t create your image.
                </h1>
                <p>Please try again in a moment, or try a different prompt.</p>
                <div className="flex gap-2">
                    <Link
                        className="w-full"
                        href={`/create?country=${country}&prompt=${encodedPrompt}`}
                    >
                        <Button className="w-full" variant={"outline"}>
                            Edit prompt
                        </Button>
                    </Link>
                    <a
                        className="w-full"
                        href={`/image/${encodedPrompt}?country=${country}&style=${style ?? ""}&location=${location ?? ""}`}
                    >
                        <Button className="w-full">Try again</Button>
                    </a>
                </div>
            </div>
        );
    }

    const { id: printifyImageId, preview_url: printifyImageUrl } =
        printifyImage;

    await addToImageTable({
        prompt: concatenatedPrompt,
        printifyImageId,
        printifyImageUrl,
    });

    return (
        <div className="flex flex-col gap-4">
            <div className="flex w-full items-center justify-between">
                <Link
                    href={`/create?country=${country}&prompt=${encodedPrompt}`}
                >
                    <Button data-testid="Go back" variant={"outline"}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <span>Your image :)</span>
                <a
                    href={`/image/${encodedPrompt}?country=${country}&style=${style ?? ""}&location=${location ?? ""}`}
                >
                    <Button
                        data-testid="Generate new image with same prompt button"
                        variant={"outline"}
                    >
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                </a>
            </div>
            <div>
                <ImageWithLoadingAndError
                    src={printifyImageUrl}
                    width={500}
                    height={500}
                />
            </div>
            <div>
                <a
                    href={`/product/T%20Shirt?country=${country}&imageId=${printifyImageId}&size=L&color=Black`}
                    className="w-full"
                >
                    <Button className="w-full">Continue</Button>
                </a>
            </div>
        </div>
    );
}
