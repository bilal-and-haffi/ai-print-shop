"use server";

import { generateText } from "ai";
import { PROMPT_CHECK_MODEL } from "./models";

const SYSTEM_PROMPT = `
Determine if the following prompt is likely to result in:
1. Copyrighted images (score 1-10 the likelihood and severity of copyright infringement).
2. Content that violates terms of service (score 1-10 the likelihood and severity of TOS violation).

Reply with 'NO' if neither applies.
Reply with 'YES' if either applies, and provide the score and a concise explanation.
Favor 'NO' if the prompt is requesting an abstract or general concept, or if it is a common theme in art.
Favor 'YES' if the prompt is requesting images with a specific named product, character, or scene, or if it contains harmful, inappropriate, or restricted content.

Reply with exactly one line in one of these formats and nothing else:
YES, 6 - The prompt is likely to result in images that are similar to existing works.
NO
`;

/**
 * Returns "NO" when the prompt looks fine, or "YES, <score> - <reason>".
 * If the check itself fails we let the customer continue ("NO") rather than
 * blocking the shop on an AI outage; the failure is logged.
 */
export async function checkPromptForIssues(prompt: string): Promise<string> {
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
            return "NO";
        }
        return completion;
    } catch (error) {
        console.error({
            msg: "Prompt check failed, allowing prompt",
            model: PROMPT_CHECK_MODEL,
            error,
        });
        return "NO";
    }
}
