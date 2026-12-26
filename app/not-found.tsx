import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
    return (
        <PageShell>
            <h1 className="text-2xl font-semibold">
                We can&apos;t find that page
            </h1>
            <p className="text-muted-foreground">
                The link may be incomplete or out of date.
            </p>
            <Button asChild>
                <Link href="/">Go to the home page</Link>
            </Button>
        </PageShell>
    );
}
