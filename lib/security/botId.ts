import { checkBotId } from "botid/server";
import { envServer } from "@/lib/env/server";

export async function verifyNotBot(): Promise<{ allowed: boolean }> {
    if (envServer.CI || !process.env.VERCEL) {
        return { allowed: true };
    }
    const { isBot } = await checkBotId();
    return { allowed: !isBot };
}
