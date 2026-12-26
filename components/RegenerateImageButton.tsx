"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { CountryCode } from "@/lib/stripe/createCheckoutSession";

export function RegenerateImageButton({
    prompt,
    style = "None",
    location = "None",
    country,
    onGenerated,
    className,
}: {
    prompt: string;
    style?: string;
    location?: string;
    country: CountryCode;
    onGenerated?: (id: string) => void;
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
                body: JSON.stringify({
                    prompt,
                    style: style || "None",
                    location: location || "None",
                    country: country || "GB",
                }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data.id) {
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
                return;
            }
            onGenerated?.(data.id);
            router.push(
                `/image/${data.id}?country=${country || "GB"}&style=${encodeURIComponent(style || "None")}&location=${encodeURIComponent(location || "None")}`,
            );
        } catch (error) {
            console.error({ msg: "Regenerate image failed", error });
            toast({
                title: "Couldn't generate image",
                description: "Please try again in a moment.",
                variant: "destructive",
            });
        } finally {
            setIsGenerating(false);
        }
    }

    return (
        <Button
            type="button"
            data-testid="Generate new image with same prompt button"
            variant="outline"
            aria-label="Try another version"
            className={className}
            onClick={handleRegenerate}
            disabled={isGenerating}
        >
            <RefreshCw
                className={`h-4 w-4 ${isGenerating ? "animate-spin" : ""}`}
            />
        </Button>
    );
}
