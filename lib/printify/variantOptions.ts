import { Variant } from "@/interfaces/Printify/Variant";
import { customSort } from "@/lib/customSort";

const PREFERRED_VALUES_BY_TYPE: Record<string, string> = {
    color: "Black",
    size: "L",
};

function pickFallbackValue(
    values: string[],
    optionType: string,
): string | undefined {
    const preferred = PREFERRED_VALUES_BY_TYPE[optionType];
    if (preferred && values.includes(preferred)) {
        return preferred;
    }
    return values[0];
}

export function resolveSelectedOptions(
    variants: Variant[],
    optionTypes: string[],
    requested: Record<string, string | null | undefined>,
): Record<string, string> {
    if (variants.length === 0 || optionTypes.length === 0) {
        return {};
    }

    const exactMatch = variants.find((variant) =>
        optionTypes.every(
            (type) =>
                requested[type] && variant.options[type] === requested[type],
        ),
    );
    if (exactMatch) {
        const result: Record<string, string> = {};
        for (const type of optionTypes) {
            result[type] = exactMatch.options[type];
        }
        return result;
    }

    const resolved: Record<string, string> = {};
    let pool = variants;

    for (const type of optionTypes) {
        const available = Array.from(
            new Set(
                pool.map((variant) => variant.options[type]).filter(Boolean),
            ),
        ).sort(customSort);

        const reqValue = requested[type];
        const chosen =
            reqValue && available.includes(reqValue)
                ? reqValue
                : pickFallbackValue(available, type);

        if (chosen !== undefined) {
            resolved[type] = chosen;
            pool = pool.filter((variant) => variant.options[type] === chosen);
        }
    }

    return resolved;
}

export function getCompatibleOptionValues(
    variants: Variant[],
    optionTypes: string[],
    selectedOptions: Record<string, string>,
    targetType: string,
): string[] {
    const targetIndex = optionTypes.indexOf(targetType);
    if (targetIndex === -1) {
        return [];
    }

    const precedingTypes = optionTypes.slice(0, targetIndex);
    const pool =
        precedingTypes.length === 0
            ? variants
            : variants.filter((variant) =>
                  precedingTypes.every(
                      (type) =>
                          !selectedOptions[type] ||
                          variant.options[type] === selectedOptions[type],
                  ),
              );

    return Array.from(
        new Set(
            pool.map((variant) => variant.options[targetType]).filter(Boolean),
        ),
    ).sort(customSort);
}

export function applyOptionChange(
    variants: Variant[],
    optionTypes: string[],
    currentOptions: Record<string, string>,
    changedType: string,
    newValue: string,
): Record<string, string> {
    const candidate = { ...currentOptions, [changedType]: newValue };
    const exactMatch = variants.find((variant) =>
        optionTypes.every((type) => variant.options[type] === candidate[type]),
    );
    if (exactMatch) {
        return candidate;
    }

    const matchingChanged = variants.filter(
        (variant) => variant.options[changedType] === newValue,
    );
    if (matchingChanged.length === 0) {
        return resolveSelectedOptions(variants, optionTypes, currentOptions);
    }

    const resolved: Record<string, string> = { [changedType]: newValue };
    let pool = matchingChanged;

    for (const type of optionTypes) {
        if (type === changedType) continue;
        const available = Array.from(
            new Set(
                pool.map((variant) => variant.options[type]).filter(Boolean),
            ),
        ).sort(customSort);

        const currentVal = currentOptions[type];
        const chosen =
            currentVal && available.includes(currentVal)
                ? currentVal
                : pickFallbackValue(available, type);

        if (chosen !== undefined) {
            resolved[type] = chosen;
            pool = pool.filter((variant) => variant.options[type] === chosen);
        }
    }

    return resolved;
}
