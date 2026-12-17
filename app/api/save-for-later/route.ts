import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email/sendEmail";
import { envServer } from "@/lib/env/server";
import { verifyNotBot } from "@/lib/security/botId";
import {
    consumeRateLimit,
    getClientIp,
    hashClientIp,
} from "@/lib/security/rateLimit";

const BASE_PROD_URL = "https://www.ai-print-shop.com";

const saveForLaterSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please enter a valid email address")
        .max(254),
    path: z
        .string()
        .trim()
        .max(500)
        .refine(
            (val) =>
                val.startsWith("/product/") &&
                !val.startsWith("//") &&
                !val.includes("://") &&
                !/[\r\n]/.test(val),
            { message: "Invalid product path" },
        ),
});

export async function POST(request: NextRequest) {
    const { allowed: isNotBot } = await verifyNotBot();
    if (!isNotBot) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    if (!envServer.CI) {
        const ipHash = hashClientIp(getClientIp(request));
        const rateLimit = await consumeRateLimit({
            bucketKey: `save_for_later:ip:${ipHash}`,
            limit: 5,
            windowMs: 60 * 60 * 1000,
        });
        if (!rateLimit.allowed) {
            return NextResponse.json(
                { error: "Too many email requests. Please try again later." },
                { status: 429 },
            );
        }
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const parsed = saveForLaterSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? "Invalid request" },
            { status: 400 },
        );
    }

    await sendEmail({
        emailAddress: parsed.data.email,
        body: `Resume your purchase: ${BASE_PROD_URL}${parsed.data.path}`,
        subject: "Resume your purchase",
    });

    return NextResponse.json({ ok: true });
}
