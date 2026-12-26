"use client";

import { capitalize } from "lodash";
import { useEffect, useRef } from "react";
import { Slider } from "@/components/ui/slider";
import { getSwatch } from "@/lib/printify/colours";
import { cn } from "@/lib/utils";
import type { Placement } from "./ProductDetails";

const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const choiceClass = (selected: boolean) =>
    cn(
        "h-11 min-w-[52px] rounded-[10px] border px-3.5 text-sm font-medium disabled:opacity-50",
        focusRing,
        selected
            ? "border-foreground bg-foreground text-background"
            : "border-glass-line text-foreground hover:border-glass-line-strong",
    );

/** A colour's dot. Two-tone products get half of each. */
export function Swatch({
    name,
    hexCodes,
    className,
}: {
    name: string;
    hexCodes?: string[];
    className?: string;
}) {
    const [first, second = first] = getSwatch(name, hexCodes);
    if (!first) return null;
    return (
        <span
            aria-hidden
            className={cn(
                "block flex-none rounded-full ring-1 ring-white/25",
                className,
            )}
            style={{
                backgroundImage: `linear-gradient(135deg, ${first} 50%, ${second} 50%)`,
            }}
        />
    );
}

/** Every value of one option. Long lists scroll inside the panel. */
export function OptionChoices({
    type,
    label,
    values,
    selected,
    hexCodes,
    onChange,
}: {
    type: string;
    label: string;
    values: string[];
    selected?: string;
    hexCodes: Record<string, string[] | undefined>;
    onChange: (value: string) => void;
}) {
    const listRef = useRef<HTMLDivElement>(null);
    // Start at the chosen value without moving the page.
    useEffect(() => {
        const list = listRef.current;
        const chosen = list?.querySelector<HTMLElement>("[aria-pressed=true]");
        if (list && chosen) {
            list.scrollTop =
                chosen.offsetTop -
                (list.clientHeight - chosen.offsetHeight) / 2;
        }
    }, []);

    return (
        <div
            ref={listRef}
            role="group"
            aria-label={label}
            className={cn(
                "relative -mx-1 flex max-h-[232px] flex-wrap overflow-y-auto p-1",
                type === "color" ? "gap-1" : "gap-2",
            )}
        >
            {values.map((value) => {
                const isSelected = value === selected;
                if (
                    type === "color" &&
                    getSwatch(value, hexCodes[value]).length > 0
                ) {
                    return (
                        <button
                            key={value}
                            type="button"
                            aria-label={value}
                            title={value}
                            aria-pressed={isSelected}
                            onClick={() => onChange(value)}
                            className={cn(
                                "grid h-11 w-11 place-items-center rounded-full border-2",
                                focusRing,
                                isSelected
                                    ? "border-foreground"
                                    : "border-transparent",
                            )}
                        >
                            <Swatch
                                name={value}
                                hexCodes={hexCodes[value]}
                                className="h-8 w-8"
                            />
                        </button>
                    );
                }
                return (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onChange(value)}
                        className={choiceClass(isSelected)}
                    >
                        {value}
                    </button>
                );
            })}
        </div>
    );
}

const SLIDERS = [
    { key: "scale", label: "Size" },
    { key: "x", label: "Left to right" },
    { key: "y", label: "Up and down" },
] as const;

/** Side, size and position of the design. */
export function PlacementChoices({
    placement,
    sides,
    disabled,
    isDefault,
    onDraft,
    onCommit,
    onReset,
}: {
    placement: Placement;
    /** Empty when the product has only one side. */
    sides: string[];
    disabled: boolean;
    isDefault: boolean;
    onDraft: (placement: Placement) => void;
    onCommit: (placement: Placement) => void;
    onReset: () => void;
}) {
    return (
        <div role="group" aria-label="Design">
            {sides.length > 0 && (
                <div className="mb-2 grid grid-cols-2 gap-2">
                    {sides.map((side) => {
                        const selected = placement.position === side;
                        return (
                            <button
                                key={side}
                                type="button"
                                aria-pressed={selected}
                                disabled={disabled}
                                className={choiceClass(selected)}
                                onClick={() => {
                                    if (!selected) {
                                        onCommit({
                                            ...placement,
                                            position: side,
                                        });
                                    }
                                }}
                            >
                                {capitalize(side)}
                            </button>
                        );
                    })}
                </div>
            )}
            {SLIDERS.map(({ key, label }) => (
                <div key={key} className="flex items-center gap-4">
                    <span
                        id={`${key}-label`}
                        className="w-24 flex-none text-left text-sm text-muted-foreground"
                    >
                        {label}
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
                    <span className="w-10 flex-none text-right text-sm tabular-nums">
                        {Math.round(placement[key] * 100)}%
                    </span>
                </div>
            ))}
            {/* Always here: appearing mid-drag would move the sliders. */}
            <button
                type="button"
                disabled={disabled || isDefault}
                onClick={onReset}
                className={cn(
                    "h-11 rounded-md text-sm underline underline-offset-4 disabled:opacity-40",
                    focusRing,
                )}
            >
                Reset placement
            </button>
        </div>
    );
}
