"use client";

import { capitalize } from "lodash";
import { useEffect, useRef } from "react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { getSwatch } from "@/lib/printify/colours";
import { cn } from "@/lib/utils";

const MAX_PILLS = 8;

export const pillClass = (selected: boolean) =>
    cn(
        "flex h-[46px] min-w-[46px] items-center justify-center whitespace-nowrap rounded-[14px] px-3 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:opacity-50",
        selected
            ? "bg-primary text-primary-foreground"
            : "bg-glass-fill text-foreground hover:bg-accent",
    );

/** Swatches for colours, pills for short lists, a dropdown for long ones. */
export function OptionPicker({
    type,
    values,
    selected,
    hexCodes,
    onChange,
}: {
    type: string;
    values: string[];
    selected?: string;
    hexCodes: Record<string, string[] | undefined>;
    onChange: (value: string) => void;
}) {
    const label = type === "color" ? "Colour" : capitalize(type);
    const rowRef = useRef<HTMLDivElement>(null);

    // Bring the chosen value into view without moving the page.
    useEffect(() => {
        const row = rowRef.current;
        const button = row?.querySelector<HTMLElement>("[aria-pressed=true]");
        if (!row || !button) return;
        const hidden =
            button.offsetLeft < row.scrollLeft ||
            button.offsetLeft + button.offsetWidth >
                row.scrollLeft + row.clientWidth;
        if (hidden) {
            row.scrollLeft =
                button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2;
        }
    }, [selected]);

    if (type !== "color" && values.length > MAX_PILLS) {
        return (
            <Select value={selected} onValueChange={onChange}>
                <SelectTrigger
                    aria-label={label}
                    className="h-[46px] rounded-[14px] border-0 bg-glass-fill text-[15px]"
                >
                    <SelectValue placeholder={label} />
                </SelectTrigger>
                <SelectContent>
                    {values.map((value) => (
                        <SelectItem key={value} value={value} className="py-3">
                            {value}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        );
    }

    return (
        <div
            ref={rowRef}
            role="group"
            aria-label={label}
            className={cn(
                "glass-scroll-row relative -mx-[18px] -my-1 px-[18px] py-1",
                type === "color" ? "gap-2.5" : "gap-2",
            )}
        >
            {values.map((value) => {
                const isSelected = value === selected;
                const swatch =
                    type === "color" ? getSwatch(value, hexCodes[value]) : [];
                if (swatch.length === 0) {
                    return (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onChange(value)}
                            className={cn(
                                pillClass(isSelected),
                                "flex-shrink-0 flex-grow",
                            )}
                        >
                            {value}
                        </button>
                    );
                }
                const [first, second = first] = swatch;
                return (
                    <button
                        key={value}
                        type="button"
                        aria-label={value}
                        title={value}
                        aria-pressed={isSelected}
                        onClick={() => onChange(value)}
                        style={{
                            backgroundImage: `linear-gradient(135deg, ${first} 50%, ${second} 50%)`,
                        }}
                        className={cn(
                            "h-11 w-11 flex-shrink-0 rounded-full bg-origin-border focus-visible:ring-2 focus-visible:ring-foreground",
                            isSelected
                                ? "border-[3px] border-card outline outline-2 outline-primary"
                                : "border border-[#5c626e]",
                        )}
                    />
                );
            })}
        </div>
    );
}
