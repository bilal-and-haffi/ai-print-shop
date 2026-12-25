// Models are called through Vercel AI Gateway. On Vercel, auth is automatic (OIDC).
// Locally, set AI_GATEWAY_API_KEY or run `vercel env pull` to get VERCEL_OIDC_TOKEN.
// Override any model without a code change by setting these env vars.
export const PROMPT_CHECK_MODEL =
    process.env.AI_PROMPT_CHECK_MODEL ?? "google/gemini-2.5-flash-lite";
export const IMAGE_MODEL =
    process.env.AI_IMAGE_MODEL ?? "google/gemini-2.5-flash-image";
// Gemini cannot return transparent pixels, so cut-out designs use this one.
export const TRANSPARENT_IMAGE_MODEL =
    process.env.AI_TRANSPARENT_IMAGE_MODEL ?? "openai/gpt-image-2.5-flare";
