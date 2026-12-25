import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { addToImageTable } from "@/db/image";
import { addOptionsToPrompt } from "@/lib/addOptionsToPrompt";
import { checkPromptForIssues } from "@/lib/ai/copyrightCheck";
import { envServer } from "@/lib/env/server";
import { generateImageBase64 } from "@/lib/images/generateImage";
import { postBase64ImageToPrintify } from "@/lib/printify/postBase64ImageToPrintify";
import { postUrlImageToPrintify } from "@/lib/printify/postImageToPrintify";
import {
    backgroundOptions,
    locationOptions,
    styleOptions,
} from "@/lib/prompts/options";
import { verifyNotBot } from "@/lib/security/botId";
import {
    consumeImageGenerationQuota,
    consumeRateLimit,
    getClientIp,
    hashClientIp,
} from "@/lib/security/rateLimit";
import { PrintifyImageResponse } from "@/interfaces/PrintifyTypes";

export const maxDuration = 60;

const TEST_IMAGE_URL =
    "https://cdn.pixabay.com/photo/2014/06/03/19/38/test-361512_640.jpg";

const generateImageSchema = z.object({
    prompt: z
        .string()
        .trim()
        .min(1, "Prompt is required")
        .max(1000, "Prompt is too long"),
    style: z.enum(styleOptions).default("None"),
    location: z.enum(locationOptions).default("None"),
    background: z.enum(backgroundOptions).default("Full scene"),
    country: z.enum(["GB", "US"]).default("GB"),
});

export async function POST(request: NextRequest) {
    const { allowed: isNotBot } = await verifyNotBot();
    if (!isNotBot) {
        return NextResponse.json(
            { error: "Access denied. Please refresh and try again." },
            { status: 403 },
        );
    }

    let rawBody: unknown;
    try {
        rawBody = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const parsed = generateImageSchema.safeParse(rawBody);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? "Invalid prompt" },
            { status: 400 },
        );
    }

    const { prompt, style, location, background } = parsed.data;
    const isTestPrompt =
        prompt === "test prompt" && envServer.VERCEL_ENV !== "production";

    const ipHash = hashClientIp(getClientIp(request));

    if (!isTestPrompt && !envServer.CI) {
        const throttle = await consumeRateLimit({
            bucketKey: `ai_gen_req:ip:${ipHash}`,
            limit: 20,
            windowMs: 60 * 60 * 1000,
        });
        if (!throttle.allowed) {
            return NextResponse.json(
                {
                    error: "Too many requests. Please wait a bit before trying again.",
                },
                { status: 429 },
            );
        }
    }

    const concatenatedPrompt = addOptionsToPrompt({
        style,
        location,
        background,
        decodedPrompt: prompt,
    });

    if (!isTestPrompt) {
        try {
            const check = await checkPromptForIssues(concatenatedPrompt);
            if (check.blocked) {
                return NextResponse.json(
                    {
                        blocked: true,
                        reason:
                            check.reason ??
                            "This prompt cannot be printed due to copyright or content guidelines.",
                    },
                    { status: 422 },
                );
            }
        } catch (error) {
            console.error({ msg: "Prompt screening error", error });
            return NextResponse.json(
                {
                    error: "Something went wrong checking your prompt. Please try again.",
                },
                { status: 503 },
            );
        }

        if (!envServer.CI) {
            const quota = await consumeImageGenerationQuota(ipHash);
            if (!quota.allowed) {
                const retryAfterSeconds = Math.max(
                    1,
                    Math.ceil((quota.resetAt.getTime() - Date.now()) / 1000),
                );
                const message =
                    quota.scope === "global"
                        ? "Daily shop image limit reached. Please try again tomorrow."
                        : "You've reached the daily limit of 5 generated images. Please try again tomorrow.";
                return NextResponse.json(
                    { error: message },
                    {
                        status: 429,
                        headers: {
                            "Retry-After": String(retryAfterSeconds),
                        },
                    },
                );
            }
        }
    }

    let printifyImage: PrintifyImageResponse;
    try {
        if (isTestPrompt) {
            printifyImage = await postUrlImageToPrintify(
                TEST_IMAGE_URL,
                "testImage.jpg",
            );
        } else {
            const base64 = await generateImageBase64(concatenatedPrompt);
            printifyImage = await postBase64ImageToPrintify(
                base64,
                "generatedImage.png",
            );
        }
    } catch (error) {
        console.error({ msg: "Image generation failed", error });
        return NextResponse.json(
            {
                error: "Sorry, we couldn't create your image. Please try again in a moment.",
            },
            { status: 502 },
        );
    }

    await addToImageTable({
        prompt: concatenatedPrompt,
        printifyImageId: printifyImage.id,
        printifyImageUrl: printifyImage.preview_url,
    });

    return NextResponse.json(
        {
            id: printifyImage.id,
            previewUrl: printifyImage.preview_url,
            prompt: concatenatedPrompt,
        },
        { status: 201 },
    );
}
