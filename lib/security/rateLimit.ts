import crypto from "node:crypto";
import { client } from "@/db/client";
import { envServer } from "@/lib/env/server";

export interface RateLimitRow {
    count: number;
    reset_at: Date | string;
}

export type RateLimitQueryFn = (
    sql: string,
    params?: unknown[],
) => Promise<RateLimitRow[]>;

const CREATE_RATE_LIMITS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS rate_limits (
    bucket_key TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0,
    reset_at TIMESTAMPTZ NOT NULL
)`;

const UPSERT_RATE_LIMIT_SQL = `
INSERT INTO rate_limits (bucket_key, count, reset_at)
VALUES ($1, 1, $2::timestamptz)
ON CONFLICT (bucket_key) DO UPDATE
SET
    count = CASE
        WHEN rate_limits.reset_at <= $3::timestamptz THEN 1
        ELSE rate_limits.count + 1
    END,
    reset_at = CASE
        WHEN rate_limits.reset_at <= $3::timestamptz THEN $2::timestamptz
        ELSE rate_limits.reset_at
    END
RETURNING count, reset_at`;

let ensureTablePromise: Promise<void> | null = null;

async function defaultQueryFn(
    sql: string,
    params: unknown[] = [],
): Promise<RateLimitRow[]> {
    const rows = await client.unsafe(sql, params as (string | number | Date)[]);
    return rows as unknown as RateLimitRow[];
}

export async function ensureRateLimitsTable(
    queryFn: RateLimitQueryFn = defaultQueryFn,
): Promise<void> {
    if (queryFn !== defaultQueryFn) {
        await queryFn(CREATE_RATE_LIMITS_TABLE_SQL);
        return;
    }
    if (!ensureTablePromise) {
        ensureTablePromise = queryFn(CREATE_RATE_LIMITS_TABLE_SQL)
            .then(() => undefined)
            .catch((error) => {
                ensureTablePromise = null;
                throw error;
            });
    }
    await ensureTablePromise;
}

export function getClientIp(request: Request): string {
    const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
    if (vercelForwarded) {
        const first = vercelForwarded.split(",")[0]?.trim();
        if (first) return first;
    }
    const forwardedFor = request.headers.get("x-forwarded-for");
    if (forwardedFor) {
        const first = forwardedFor.split(",")[0]?.trim();
        if (first) return first;
    }
    const realIp = request.headers.get("x-real-ip")?.trim();
    if (realIp) return realIp;
    return "unknown";
}

export function hashClientIp(ip: string): string {
    const salt =
        envServer.RATE_LIMIT_SALT ?? envServer.DATABASE_URL.slice(0, 16);
    return crypto.createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export function getUtcDateKey(now: Date = new Date()): string {
    return now.toISOString().slice(0, 10);
}

export function msUntilNextUtcMidnight(now: Date = new Date()): number {
    const nextMidnight = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 1,
        0,
        0,
        0,
        0,
    );
    return Math.max(1000, nextMidnight - now.getTime());
}

export async function consumeRateLimit({
    bucketKey,
    limit,
    windowMs,
    now = new Date(),
    queryFn,
}: {
    bucketKey: string;
    limit: number;
    windowMs: number;
    now?: Date;
    queryFn?: RateLimitQueryFn;
}): Promise<{
    allowed: boolean;
    count: number;
    remaining: number;
    resetAt: Date;
}> {
    const runQuery = queryFn ?? defaultQueryFn;
    if (!queryFn) {
        await ensureRateLimitsTable(runQuery);
    }

    const nextResetAt = new Date(now.getTime() + windowMs);
    const rows = await runQuery(UPSERT_RATE_LIMIT_SQL, [
        bucketKey,
        nextResetAt.toISOString(),
        now.toISOString(),
    ]);

    const row = rows[0];
    if (!row) {
        throw new Error("Rate limit upsert returned no rows");
    }

    const count = Number(row.count);
    const resetAt =
        row.reset_at instanceof Date ? row.reset_at : new Date(row.reset_at);
    const allowed = count <= limit;
    const remaining = Math.max(0, limit - count);

    return { allowed, count, remaining, resetAt };
}

function parseLimitEnv(value: string | undefined, fallback: number): number {
    if (!value) return fallback;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export async function consumeImageGenerationQuota(
    ipHash: string,
    now: Date = new Date(),
    queryFn?: RateLimitQueryFn,
): Promise<{
    allowed: boolean;
    scope?: "global" | "ip";
    resetAt: Date;
}> {
    const utcDay = getUtcDateKey(now);
    const windowMs = msUntilNextUtcMidnight(now);

    const globalLimit = parseLimitEnv(envServer.AI_DAILY_GLOBAL_LIMIT, 50);
    const globalResult = await consumeRateLimit({
        bucketKey: `ai_gen:global:${utcDay}`,
        limit: globalLimit,
        windowMs,
        now,
        queryFn,
    });
    if (!globalResult.allowed) {
        return {
            allowed: false,
            scope: "global",
            resetAt: globalResult.resetAt,
        };
    }

    const ipLimit = parseLimitEnv(envServer.AI_DAILY_IP_LIMIT, 5);
    const ipResult = await consumeRateLimit({
        bucketKey: `ai_gen:ip:${ipHash}:${utcDay}`,
        limit: ipLimit,
        windowMs,
        now,
        queryFn,
    });
    if (!ipResult.allowed) {
        return {
            allowed: false,
            scope: "ip",
            resetAt: ipResult.resetAt,
        };
    }

    return { allowed: true, resetAt: ipResult.resetAt };
}
