"use client";

import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
} from "@/components/ui/card";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ErrorPage({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    console.error({ error });
    const router = useRouter();

    return (
        <PageShell>
            <Card>
                <CardHeader>
                    <p>Sorry, something went wrong.</p>
                </CardHeader>
                <CardContent>
                    <p>Please go back and try again.</p>
                    <br />
                    <p>You can tell us what happened below.</p>
                    <br />
                    <p> This will help us solve it as soon as possible.</p>
                </CardContent>
                <CardFooter className="flex flex-col gap-4">
                    <Button className="w-full" onClick={() => reset()}>
                        Try again
                    </Button>
                    <Button className="w-full" onClick={() => router.back()}>
                        Go back
                    </Button>
                    <Link href="/support" className="w-full">
                        <Button variant={"secondary"} className="w-full">
                            Tell us what happened
                        </Button>
                    </Link>
                </CardFooter>
            </Card>
        </PageShell>
    );
}
