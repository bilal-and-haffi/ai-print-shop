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
    getClientIp: jest.fn(() => "198.51.100.10"),
    hashClientIp: jest.fn(() => "hashed-ip"),
}));
jest.mock("@/lib/email/sendEmail", () => ({
    sendEmail: jest.fn(),
}));

import { NextRequest } from "next/server";
import { POST } from "./route";
import { verifyNotBot } from "@/lib/security/botId";
import { consumeRateLimit } from "@/lib/security/rateLimit";
import { sendEmail } from "@/lib/email/sendEmail";

function makeRequest(body: unknown): NextRequest {
    return new NextRequest("https://www.ai-print-shop.com/api/save-for-later", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
}

describe("POST /api/save-for-later", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (verifyNotBot as jest.Mock).mockResolvedValue({ allowed: true });
        (consumeRateLimit as jest.Mock).mockResolvedValue({ allowed: true });
        (sendEmail as jest.Mock).mockResolvedValue("email_123");
    });

    it.each([
        "https://evil.com/phish",
        "//evil.com/phish",
        "/admin/secret",
        "/product/tee\nhttps://evil.com",
    ])("rejects invalid path %s with 400", async (badPath) => {
        const res = await POST(
            makeRequest({ email: "user@example.com", path: badPath }),
        );
        expect(res.status).toBe(400);
        expect(sendEmail).not.toHaveBeenCalled();
    });

    it("returns 403 when BotID rejects the request", async () => {
        (verifyNotBot as jest.Mock).mockResolvedValue({ allowed: false });

        const res = await POST(
            makeRequest({
                email: "user@example.com",
                path: "/product/T%20Shirt?imageId=123",
            }),
        );
        expect(res.status).toBe(403);
        expect(sendEmail).not.toHaveBeenCalled();
    });

    it("sends fixed server-constructed template to validated email for valid product path", async () => {
        const res = await POST(
            makeRequest({
                email: "buyer@example.com",
                path: "/product/T%20Shirt?imageId=123",
            }),
        );
        expect(res.status).toBe(200);
        expect(sendEmail).toHaveBeenCalledWith({
            emailAddress: "buyer@example.com",
            body: "Resume your purchase: https://www.ai-print-shop.com/product/T%20Shirt?imageId=123",
            subject: "Resume your purchase",
        });
    });
});
