jest.mock("@/db/client", () => ({
    client: {
        unsafe: jest.fn(),
    },
}));

import {
    consumeImageGenerationQuota,
    consumeRateLimit,
    getClientIp,
    hashClientIp,
    RateLimitQueryFn,
} from "./rateLimit";

function createInMemoryRateLimitQuery(): RateLimitQueryFn {
    const store = new Map<string, { count: number; resetAt: Date }>();

    return async (_sql: string, params: unknown[] = []) => {
        const bucketKey = String(params[0]);
        const nextResetAt = new Date(String(params[1]));
        const now = new Date(String(params[2]));

        const existing = store.get(bucketKey);
        if (!existing || existing.resetAt <= now) {
            const entry = { count: 1, resetAt: nextResetAt };
            store.set(bucketKey, entry);
            return [{ count: entry.count, reset_at: entry.resetAt }];
        }

        existing.count += 1;
        return [{ count: existing.count, reset_at: existing.resetAt }];
    };
}

describe("rateLimit", () => {
    it("allows requests up to limit, blocks limit + 1, and resets after window expiry", async () => {
        const queryFn = createInMemoryRateLimitQuery();
        const t0 = new Date("2026-12-16T12:00:00.000Z");

        const r1 = await consumeRateLimit({
            bucketKey: "test:ip:1",
            limit: 2,
            windowMs: 60_000,
            now: t0,
            queryFn,
        });
        expect(r1).toMatchObject({ allowed: true, count: 1, remaining: 1 });

        const r2 = await consumeRateLimit({
            bucketKey: "test:ip:1",
            limit: 2,
            windowMs: 60_000,
            now: new Date("2026-12-16T12:00:30.000Z"),
            queryFn,
        });
        expect(r2).toMatchObject({ allowed: true, count: 2, remaining: 0 });

        const r3 = await consumeRateLimit({
            bucketKey: "test:ip:1",
            limit: 2,
            windowMs: 60_000,
            now: new Date("2026-12-16T12:00:45.000Z"),
            queryFn,
        });
        expect(r3).toMatchObject({ allowed: false, count: 3, remaining: 0 });

        const r4 = await consumeRateLimit({
            bucketKey: "test:ip:1",
            limit: 2,
            windowMs: 60_000,
            now: new Date("2026-12-16T12:01:01.000Z"),
            queryFn,
        });
        expect(r4).toMatchObject({ allowed: true, count: 1, remaining: 1 });
    });

    it("hashes client IPs deterministically without exposing the raw IP", () => {
        const ip = "203.0.113.42";
        const hashA = hashClientIp(ip);
        const hashB = hashClientIp(ip);
        const hashOther = hashClientIp("203.0.113.43");

        expect(hashA).toBe(hashB);
        expect(hashA).not.toBe(hashOther);
        expect(hashA).not.toContain(ip);
        expect(hashA).toMatch(/^[a-f0-9]{64}$/);
    });

    it("extracts client IP from proxy headers in priority order", () => {
        const vercelReq = new Request("https://example.com", {
            headers: {
                "x-vercel-forwarded-for": "198.51.100.1, 10.0.0.1",
                "x-forwarded-for": "192.0.2.1",
            },
        });
        expect(getClientIp(vercelReq)).toBe("198.51.100.1");

        const forwardedReq = new Request("https://example.com", {
            headers: { "x-forwarded-for": "192.0.2.5, 10.0.0.2" },
        });
        expect(getClientIp(forwardedReq)).toBe("192.0.2.5");

        const noHeadersReq = new Request("https://example.com");
        expect(getClientIp(noHeadersReq)).toBe("unknown");
    });

    it("enforces per-IP daily image generation cap", async () => {
        const queryFn = createInMemoryRateLimitQuery();
        const now = new Date("2026-12-16T10:00:00.000Z");

        for (let i = 0; i < 5; i++) {
            const res = await consumeImageGenerationQuota(
                "ip-hash-1",
                now,
                queryFn,
            );
            expect(res.allowed).toBe(true);
        }

        const blocked = await consumeImageGenerationQuota(
            "ip-hash-1",
            now,
            queryFn,
        );
        expect(blocked).toMatchObject({ allowed: false, scope: "ip" });
    });
});
