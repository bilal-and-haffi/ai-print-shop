jest.mock("@/db/client", () => ({
    client: { unsafe: jest.fn() },
    dbClient: {},
}));
jest.mock("@/lib/env/server", () => ({
    envServer: {
        DATABASE_URL: "postgres://user:pass@localhost:5432/db",
        FREE_CURRENCY_API_KEY: "foo",
        PRINTIFY_API_TOKEN: "foo",
        SHOP_ID: "foo",
        STRIPE_SECRET_KEY: "foo",
        FEEDBACK_EMAIL_TO: "feedback@ai-print-shop.com",
        VERCEL_ENV: "production",
        RESEND_API_KEY: "foo",
        CI: undefined,
    },
}));
jest.mock("@/lib/security/botId", () => ({
    verifyNotBot: jest.fn(),
}));
jest.mock("@/lib/security/rateLimit", () => ({
    consumeRateLimit: jest.fn(),
    consumeImageGenerationQuota: jest.fn(),
    getClientIp: jest.fn(() => "198.51.100.10"),
    hashClientIp: jest.fn(() => "hashed-ip"),
}));
jest.mock("@/lib/ai/copyrightCheck", () => ({
    checkPromptForIssues: jest.fn(),
}));
jest.mock("@/lib/images/generateImage", () => ({
    generateImageBase64: jest.fn(),
}));
jest.mock("@/lib/printify/postBase64ImageToPrintify", () => ({
    postBase64ImageToPrintify: jest.fn(),
}));
jest.mock("@/lib/printify/postImageToPrintify", () => ({
    postUrlImageToPrintify: jest.fn(),
}));
jest.mock("@/db/image", () => ({
    addToImageTable: jest.fn(),
}));

import { NextRequest } from "next/server";
import { POST } from "./route";
import { verifyNotBot } from "@/lib/security/botId";
import {
    consumeImageGenerationQuota,
    consumeRateLimit,
} from "@/lib/security/rateLimit";
import { checkPromptForIssues } from "@/lib/ai/copyrightCheck";
import { generateImageBase64 } from "@/lib/images/generateImage";
import { postBase64ImageToPrintify } from "@/lib/printify/postBase64ImageToPrintify";
import { addToImageTable } from "@/db/image";

function makeRequest(body: unknown): NextRequest {
    return new NextRequest(
        "https://www.ai-print-shop.com/api/images/generate",
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        },
    );
}

describe("POST /api/images/generate", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (verifyNotBot as jest.Mock).mockResolvedValue({ allowed: true });
        (consumeRateLimit as jest.Mock).mockResolvedValue({ allowed: true });
        (consumeImageGenerationQuota as jest.Mock).mockResolvedValue({
            allowed: true,
            resetAt: new Date("2026-12-17T00:00:00.000Z"),
        });
        (checkPromptForIssues as jest.Mock).mockResolvedValue({
            blocked: false,
        });
        (generateImageBase64 as jest.Mock).mockResolvedValue("base64-img");
        (postBase64ImageToPrintify as jest.Mock).mockResolvedValue({
            id: "img_abc",
            preview_url: "https://images-api.printify.com/preview.png",
        });
        (addToImageTable as jest.Mock).mockResolvedValue(1);
    });

    it("returns 403 when BotID blocks request", async () => {
        (verifyNotBot as jest.Mock).mockResolvedValue({ allowed: false });

        const res = await POST(
            makeRequest({ prompt: "a serene mountain", country: "GB" }),
        );
        expect(res.status).toBe(403);
        expect(generateImageBase64).not.toHaveBeenCalled();
    });

    it("returns 422 and never calls image generation when prompt is flagged", async () => {
        (checkPromptForIssues as jest.Mock).mockResolvedValue({
            blocked: true,
            reason: "Mentions copyrighted character.",
        });

        const res = await POST(
            makeRequest({ prompt: "mario from nintendo", country: "GB" }),
        );
        expect(res.status).toBe(422);
        const json = await res.json();
        expect(json).toEqual({
            blocked: true,
            reason: "Mentions copyrighted character.",
        });
        expect(generateImageBase64).not.toHaveBeenCalled();
        expect(postBase64ImageToPrintify).not.toHaveBeenCalled();
        expect(consumeImageGenerationQuota).not.toHaveBeenCalled();
    });

    it("fails closed with 503 when prompt screening throws", async () => {
        (checkPromptForIssues as jest.Mock).mockRejectedValue(
            new Error("Gateway timeout"),
        );

        const res = await POST(
            makeRequest({ prompt: "a sunset over hills", country: "GB" }),
        );
        expect(res.status).toBe(503);
        expect(generateImageBase64).not.toHaveBeenCalled();
        expect(postBase64ImageToPrintify).not.toHaveBeenCalled();
    });

    it("returns 429 when daily image generation quota is exceeded", async () => {
        (consumeImageGenerationQuota as jest.Mock).mockResolvedValue({
            allowed: false,
            scope: "ip",
            resetAt: new Date(Date.now() + 60_000),
        });

        const res = await POST(
            makeRequest({ prompt: "geometric owl", country: "GB" }),
        );
        expect(res.status).toBe(429);
        expect(res.headers.get("Retry-After")).toBeTruthy();
        expect(generateImageBase64).not.toHaveBeenCalled();
    });

    it("returns 201 with created image details for a clean prompt", async () => {
        const res = await POST(
            makeRequest({
                prompt: "geometric owl",
                style: "Pixel Art",
                location: "Space",
                country: "GB",
            }),
        );
        expect(res.status).toBe(201);
        const json = await res.json();
        expect(json).toEqual({
            id: "img_abc",
            previewUrl: "https://images-api.printify.com/preview.png",
            prompt: "In this style: Pixel Art. In this location: Space. geometric owl",
        });
        expect(addToImageTable).toHaveBeenCalledTimes(1);
    });
});
