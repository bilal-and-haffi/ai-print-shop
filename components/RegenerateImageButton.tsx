"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { buildProductHref } from "@/lib/printify/defaultProductOptions";
import { DisplayName } from "@/lib/printify/productsData";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";
import { MakingOverlay } from "./MakingScreen";

/** Makes a new design from the same prompt, on the same product. */
export function RegenerateImageButton({
    prompt,
    country,
    productType,
    className,
}: {
    /** As stored, so it already holds the style and background. */
    prompt: string;
    country: CountryCode;
    productType: DisplayName;
    className?: string;
}) {
    const [isGenerating, setIsGenerating] = useState(false);
    const router = useRouter();
    const { toast } = useToast();

    async function handleRegenerate() {
        if (isGenerating || !prompt.trim()) return;
        setIsGenerating(true);
        try {
            const response = await fetch("/api/images/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt, country }),
            });
            const data = await response.json().catch(() => ({}));
            if (response.ok && data.id) {
                router.push(
                    buildProductHref({
                        productType,
                        country,
                        imageId: data.id,
                    }),
                );
                return;
            }
            toast({
                title: data.blocked
                    ? "Prompt blocked"
                    : "Couldn't generate image",
                description:
                    data.reason ??
                    data.error ??
                    "Please try again in a moment.",
                variant: "destructive",
            });
        } catch (error) {
            console.error({ msg: "Regenerate image failed", error });
            toast({
                title: "Couldn't generate image",
                description: "Please try again in a moment.",
                variant: "destructive",
            });
        }
        setIsGenerating(false);
    }

    return (
        <>
            <button
                type="button"
                data-testid="Generate new image with same prompt button"
                aria-label="Try another version"
                title="Try another version"
                onClick={handleRegenerate}
                disabled={isGenerating}
                className={className}
            >
                <RefreshCw aria-hidden className="h-5 w-5" strokeWidth={1.75} />
            </button>
            {isGenerating && (
                <MakingOverlay
                    title="Making another version"
                    estimatedTimeInMs={20_000}
                />
            )}
        </>
    );
}
