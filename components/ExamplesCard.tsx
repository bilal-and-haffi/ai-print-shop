import Link from "next/link";
import { Button } from "./ui/button";
import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
    CardFooter,
} from "./ui/card";
import Image from "next/image";
import { DisplayName } from "@/lib/printify/productsData";
import { buildProductHref } from "@/lib/printify/defaultProductOptions";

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
        <Card>
            <CardHeader>
                <CardTitle>{productType}</CardTitle>
                <CardDescription>Prompt: {prompt}</CardDescription>
            </CardHeader>
            <CardContent>
                <Image
                    alt={imageAlt}
                    src={imageSrc}
                    width={1000}
                    height={1000}
                    priority
                />
            </CardContent>
            <CardFooter>
                <Link
                    className="w-full"
                    href={buildProductHref({
                        productType: targetProductType,
                        country,
                        imageId: printifyImageId,
                    })}
                >
                    <Button className="w-full" variant={"secondary"}>
                        Browse products with this image
                    </Button>
                </Link>
            </CardFooter>
        </Card>
    );
}
