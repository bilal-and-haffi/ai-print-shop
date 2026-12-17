import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendFeedbackEmail } from "@/lib/email/sendFeedbackEmail";
import { envServer } from "@/lib/env/server";
import { verifyNotBot } from "@/lib/security/botId";
import {
    consumeRateLimit,
    getClientIp,
    hashClientIp,
} from "@/lib/security/rateLimit";

const feedbackSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please enter a valid email address")
        .optional()
        .or(z.literal("")),
    message: z
        .string()
        .trim()
        .min(1, "Please enter a message")
        .max(5000, "Message is too long"),
});

export async function POST(request: NextRequest) {
    const { allowed: isNotBot } = await verifyNotBot();
    if (!isNotBot) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    if (!envServer.CI) {
        const ipHash = hashClientIp(getClientIp(request));
        const rateLimit = await consumeRateLimit({
            bucketKey: `feedback:ip:${ipHash}`,
            limit: 5,
            windowMs: 60 * 60 * 1000,
        });
        if (!rateLimit.allowed) {
            return NextResponse.json(
                {
                    error: "Too many feedback submissions. Please try again later.",
                },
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

    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? "Invalid feedback" },
            { status: 400 },
        );
    }

    try {
        await sendFeedbackEmail({
            emailAddress: parsed.data.email || undefined,
            body: parsed.data.message,
        });
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error({ msg: "Failed to send feedback", error });
        return NextResponse.json(
            { error: "Failed to send feedback" },
            { status: 500 },
        );
    }
}
