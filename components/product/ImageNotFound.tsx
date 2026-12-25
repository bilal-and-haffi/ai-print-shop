import Link from "next/link";
import { SomethingWrongButton } from "@/components/buttons/SomethingWrongButton";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

export function ImageNotFound({ country }: { country?: string }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>We can&apos;t find that design</CardTitle>
            </CardHeader>
            <CardContent>
                <p>
                    The link may be incomplete or out of date. You can create a
                    new design in a few seconds, or start from one of our
                    examples.
                </p>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
                <Button asChild className="w-full">
                    <Link
                        href={
                            country ? `/create?country=${country}` : "/create"
                        }
                    >
                        Create a new design
                    </Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                    <Link href="/">See examples</Link>
                </Button>
                <SomethingWrongButton />
            </CardFooter>
        </Card>
    );
}
