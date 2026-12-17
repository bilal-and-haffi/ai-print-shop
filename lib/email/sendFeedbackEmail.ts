import { Resend } from "resend";
import { z } from "zod";
import { envServer } from "../env/server";

const resend = new Resend(envServer.RESEND_API_KEY);

const sendFeebackEmailToBilalSchema = z.object({
    emailAddress: z.string().trim().email().optional().or(z.literal("")),
    body: z.string().trim().min(1).max(5000),
});

export async function sendFeedbackEmail({
    emailAddress,
    body,
}: {
    emailAddress?: string;
    body: string;
}) {
    if (envServer.CI) {
        console.log("Skipping email sending on CI");
        return;
    }
    if (envServer.VERCEL_ENV === "development") {
        console.log("Skipping email sending on development environment");
        return;
    }

    sendFeebackEmailToBilalSchema.parse({
        emailAddress,
        body,
    });

    const { data, error } = await resend.emails.send({
        from: "AI Print Shop <no-reply@ai-print-shop.com>",
        to: envServer.FEEDBACK_EMAIL_TO,
        subject: "Feedback",
        text: body,
        reply_to: emailAddress || undefined,
    });
    if (error || !data?.id) {
        console.error({ msg: "Resend failed to send feedback", error });
        throw new Error(
            `Failed to send feedback email: ${error?.name ?? "unknown"} - ${error?.message ?? "no id returned"}`,
        );
    }
    console.log({ msg: "Feedback email sent", id: data.id });

    return data.id;
}
