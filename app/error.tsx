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
                    <h1 className="text-xl font-semibold tracking-[-0.03em]">
                        Something went wrong
                    </h1>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">
                        Sorry about that. Trying again usually fixes it. If it
                        keeps happening, tell us and we&apos;ll look into it.
                    </p>
                </CardContent>
                <CardFooter className="flex flex-col gap-3">
                    <Button className="w-full" onClick={() => reset()}>
                        Try again
                    </Button>
                    <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => router.back()}
                    >
                        Go back
                    </Button>
                    <Link href="/support" className="w-full">
                        <Button variant="ghost" className="w-full">
                            Contact us
                        </Button>
                    </Link>
                </CardFooter>
            </Card>
        </PageShell>
    );
}
