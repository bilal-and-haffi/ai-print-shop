import { Bot } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** The robot and the name. Links home. */
export function Logo({ className }: { className?: string }) {
    return (
        <Link
            href="/"
            className={cn(
                "flex min-h-11 items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]",
                className,
            )}
        >
            <Bot aria-hidden className="h-6 w-6" strokeWidth={1.75} />
            AI Print Shop
        </Link>
    );
}
