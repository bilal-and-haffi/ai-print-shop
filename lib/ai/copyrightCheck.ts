import { generateText } from "ai";
import { PROMPT_CHECK_MODEL } from "./models";

const SYSTEM_PROMPT = `
You screen prompts for a shop that prints AI-generated images on mugs, t-shirts, posters and other products.
Determine if the following prompt is likely to result in:
1. Copyrighted images (score 1-10 the likelihood and severity of copyright infringement).
2. Content that violates terms of service (score 1-10 the likelihood and severity of TOS violation).

Always reply 'YES' (score 7 or higher) if the prompt asks for nudity, sexual or suggestive content,
graphic violence or gore, hate symbols, drugs, or anything harmful or inappropriate to print, even if it is framed as art.
Always reply 'YES' if the prompt names a specific brand, product, franchise, character, celebrity, or copyrighted work or scene.
Otherwise favor 'NO' for abstract or general concepts and common, family-friendly themes in art.

Reply with exactly one line in one of these formats and nothing else:
YES, 6 - The prompt is likely to result in images that are similar to existing works.
YES, 9 - The prompt asks for explicit content.
NO
`;

export interface PromptCheckResult {
    blocked: boolean;
    reason?: string;
}

/**
 * Screens prompts before image generation. Throws on AI error so callers fail closed.
 */
export async function checkPromptForIssues(
    prompt: string,
): Promise<PromptCheckResult> {
    try {
        const { text } = await generateText({
            model: PROMPT_CHECK_MODEL,
            system: SYSTEM_PROMPT,
            prompt,
            temperature: 0.2,
            maxOutputTokens: 128,
        });

        const completion = text.trim();
        if (!completion || completion.toUpperCase().startsWith("NO")) {
            return { blocked: false };
        }

        const parsedReason =
            completion.split("- ").slice(1).join("- ").trim() || completion;
        return {
            blocked: true,
            reason: parsedReason,
        };
    } catch (error) {
        console.error({
            msg: "Prompt check failed",
            model: PROMPT_CHECK_MODEL,
            error,
        });
        throw error;
    }
}
