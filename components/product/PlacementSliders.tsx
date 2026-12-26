"use client";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import type { Placement } from "./ProductDetails";

const SLIDERS = [
    { key: "scale", label: "Scale" },
    { key: "x", label: "Horizontal (X)" },
    { key: "y", label: "Vertical (Y)" },
] as const;

export function PlacementSliders({
    placement,
    disabled,
    onDraft,
    onCommit,
    isDefault,
    onReset,
}: {
    placement: Placement;
    disabled: boolean;
    onDraft: (placement: Placement) => void;
    onCommit: (placement: Placement) => void;
    isDefault: boolean;
    onReset: () => void;
}) {
    return (
        <div role="group" aria-label="Adjust the design" className="space-y-1">
            {SLIDERS.map(({ key, label }) => (
                <div key={key} className="flex items-center gap-3">
                    <span
                        id={`${key}-label`}
                        className="w-40 flex-shrink-0 text-left text-sm"
                    >
                        {label}: {Math.round(placement[key] * 100)}%
                    </span>
                    <Slider
                        aria-labelledby={`${key}-label`}
                        className="h-11"
                        value={[placement[key]]}
                        min={0.1}
                        max={1}
                        step={0.1}
                        disabled={disabled}
                        onValueChange={([value]) =>
                            onDraft({ ...placement, [key]: value })
                        }
                        onValueCommit={([value]) =>
                            onCommit({ ...placement, [key]: value })
                        }
                    />
                </div>
            ))}
            {/* Always here: appearing mid-drag would move the sliders. */}
            <Button
                variant="outline"
                className="h-11 w-full"
                disabled={disabled || isDefault}
                onClick={onReset}
            >
                Reset placement
            </Button>
        </div>
    );
}
