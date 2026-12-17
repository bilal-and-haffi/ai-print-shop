import { z } from "zod";
import { config as dotEnvConfig } from "dotenv";

dotEnvConfig({
    path: process.env.CI ? "./.env.ci" : "./.env.local",
});

const envSchema = z.object({
    DATABASE_URL: z.string(),
    FREE_CURRENCY_API_KEY: z.string(),
    PRINTIFY_API_TOKEN: z.string(),
    SHOP_ID: z.string(),
    STRIPE_SECRET_KEY: z.string(),
    // Signing secret of the payment_intent.succeeded webhook endpoint (whsec_...).
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    // Where /support feedback is delivered.
    FEEDBACK_EMAIL_TO: z.string().email().default("feedback@ai-print-shop.com"),
    CI: z.string().optional(),
    VERCEL_ENV: z
        .union([
            z.literal("development"),
            z.literal("testing"),
            z.literal("preview"),
            z.literal("production"),
        ])
        .default("development"),
    RESEND_API_KEY: z.string().default("foo"),
    AI_DAILY_IP_LIMIT: z.string().optional(),
    AI_DAILY_GLOBAL_LIMIT: z.string().optional(),
    RATE_LIMIT_SALT: z.string().optional(),
});

export const envServer = envSchema.parse(process.env);
