"use client";

import { createPortal } from "react-dom";
import { ProgressBar } from "./loading/ProgressBar";

/** Covers the page while something slow is made. */
export function MakingScreen({
    title,
    detail,
    estimatedTimeInMs,
}: {
    title: string;
    detail?: string;
    estimatedTimeInMs: number;
}) {
    return (
        <div
            role="status"
            className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-5 bg-background px-8 text-center"
        >
            <p className="text-xl font-semibold">{title}</p>
            {detail && (
                <p className="line-clamp-3 max-w-sm text-sm text-muted-foreground">
                    {detail}
                </p>
            )}
            <div className="flex w-full max-w-xs justify-center">
                <ProgressBar estimatedTimeInMs={estimatedTimeInMs} />
            </div>
        </div>
    );
}

/** Same, from inside a frosted panel, whose blur would trap a fixed child. */
export function MakingOverlay(props: Parameters<typeof MakingScreen>[0]) {
    return createPortal(<MakingScreen {...props} />, document.body);
}
