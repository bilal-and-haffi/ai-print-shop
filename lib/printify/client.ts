import { PRINTIFY_BASE_URL } from "@/app/data/consts";
import { envServer } from "@/lib/env/server";

export class PrintifyApiError extends Error {
    constructor(
        public readonly method: string,
        public readonly path: string,
        public readonly status: number,
        public readonly body: unknown,
    ) {
        super(
            `Printify ${method} ${path} failed with ${status}: ${JSON.stringify(body).slice(0, 500)}`,
        );
        this.name = "PrintifyApiError";
    }
}

const WRONG_SHOP_CODE = 8104;

/** True when the product was deleted, or belongs to another Printify shop. */
export function isMissingProductError(error: unknown): boolean {
    return (
        error instanceof PrintifyApiError &&
        (error.status === 404 ||
            (error.body as { code?: number } | undefined)?.code ===
                WRONG_SHOP_CODE)
    );
}

/**
 * Calls the Printify API and returns parsed JSON. Throws PrintifyApiError on a
 * non-2xx response. Never log `init.headers`: it holds the API token.
 */
export async function printifyFetch<T>(
    path: string,
    init: {
        method?: "GET" | "POST" | "PUT" | "DELETE";
        body?: unknown;
        revalidate?: number;
    } = {},
): Promise<T> {
    const method = init.method ?? "GET";
    const useRevalidate =
        method === "GET" &&
        typeof init.revalidate === "number" &&
        !envServer.CI;

    const response = await fetch(`${PRINTIFY_BASE_URL}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${envServer.PRINTIFY_API_TOKEN}`,
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        ...(useRevalidate
            ? { next: { revalidate: init.revalidate } }
            : { cache: "no-store" }),
    });

    const text = await response.text();
    let json: unknown = undefined;
    try {
        json = text ? JSON.parse(text) : undefined;
    } catch {
        json = text;
    }

    if (!response.ok) {
        const error = new PrintifyApiError(method, path, response.status, json);
        console.error({
            msg: "Printify API error",
            method,
            path,
            status: response.status,
            body: json,
        });
        throw error;
    }
    return json as T;
}

export const shopPath = (suffix: string) =>
    `/v1/shops/${envServer.SHOP_ID}${suffix}`;
