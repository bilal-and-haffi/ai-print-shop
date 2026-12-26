"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { splitPromptOptions } from "@/lib/addOptionsToPrompt";
import { buildProductHref } from "@/lib/printify/defaultProductOptions";
import { StyleOption, styleOptions } from "@/lib/prompts/options";
import { cn } from "@/lib/utils";
import { MakingOverlay } from "./MakingScreen";
import { PromptConfirmationDialog } from "./PromptConfirmationDialog";

const FAILED = "Something went wrong making your design. Please try again.";

export function DesignForm({
    country,
    storedPrompt = "",
}: {
    country: string;
    /** An earlier design's prompt, to edit. */
    storedPrompt?: string;
}) {
    const router = useRouter();
    const [initial] = useState(() => splitPromptOptions(storedPrompt));
    const [prompt, setPrompt] = useState(initial.text);
    const [style, setStyle] = useState(initial.style);
    const [transparent, setTransparent] = useState(initial.transparent);
    const [making, setMaking] = useState(false);
    const [error, setError] = useState("");
    const [blockedReason, setBlockedReason] = useState("");

    async function onSubmit(event: FormEvent) {
        event.preventDefault();
        if (making || !prompt.trim()) return;
        setError("");
        setMaking(true);
        try {
            const response = await fetch("/api/images/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    prompt,
                    style,
                    background: transparent ? "Transparent" : "Full scene",
                    country: country === "US" ? "US" : "GB",
                }),
            });
            const data = await response.json().catch(() => ({}));
            if (response.ok && data.id) {
                // The screen stays up until the product page takes over.
                router.push(
                    buildProductHref({
                        productType: "T Shirt",
                        country,
                        imageId: data.id,
                    }),
                );
                return;
            }
            if (response.status === 422 && data.blocked) {
                setBlockedReason(
                    data.reason ??
                        "This prompt violates our copyright or content guidelines.",
                );
            } else {
                setError(data.error ?? FAILED);
            }
        } catch (cause) {
            console.error({ msg: "Image generation failed", error: cause });
            setError(FAILED);
        }
        setMaking(false);
    }

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {making && (
                <MakingOverlay
                    title="Making your design"
                    detail={prompt}
                    estimatedTimeInMs={20_000}
                />
            )}
            <PromptConfirmationDialog
                showConfirmationDialog={blockedReason !== ""}
                setShowConfirmationDialog={(open) => {
                    if (!open) setBlockedReason("");
                }}
                alertReason={blockedReason}
            />

            <label htmlFor="prompt" className="sr-only">
                Your idea
            </label>
            <input
                id="prompt"
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                required
                maxLength={1000}
                placeholder="An astronaut at an old arcade"
                autoComplete="off"
                enterKeyHint="go"
                className="h-[54px] w-full rounded-xl border border-glass-line-strong bg-glass-fill px-4 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />

            <div
                role="group"
                aria-label="Style"
                className="glass-scroll-row -mx-[18px] gap-2 px-[18px] split:-mx-7 split:px-7"
            >
                <Chip
                    selected={transparent}
                    onClick={() => setTransparent(!transparent)}
                >
                    Transparent
                </Chip>
                <span
                    aria-hidden
                    className="my-2.5 w-px flex-none bg-glass-line"
                />
                {styleOptions
                    .filter((option) => option !== "None")
                    .map((option: StyleOption) => (
                        <Chip
                            key={option}
                            selected={style === option}
                            onClick={() =>
                                setStyle(style === option ? "None" : option)
                            }
                        >
                            {option}
                        </Chip>
                    ))}
            </div>

            {error && (
                <p role="alert" className="text-sm text-red-300">
                    {error}
                </p>
            )}
            <Button
                type="submit"
                disabled={making}
                className="h-[54px] rounded-xl text-base font-semibold"
            >
                Make my design
            </Button>
        </form>
    );
}

function Chip({
    selected,
    onClick,
    children,
}: {
    selected: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onClick}
            className={cn(
                "h-11 flex-none rounded-xl border px-3.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                selected
                    ? "border-foreground bg-foreground text-background"
                    : "border-glass-line text-foreground",
            )}
        >
            {children}
        </button>
    );
}
