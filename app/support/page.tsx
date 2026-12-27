import type { Metadata } from "next";
import { SizeTable } from "@/components/SizeTable";
import { SUPPORT_EMAIL } from "@/components/SiteFooter";
import { ContactForm } from "@/components/support/ContactForm";

export const metadata: Metadata = {
    title: "Help",
    description:
        "Answers on delivery, sizing, faulty items and orders, and how to reach us.",
};

const link = "text-foreground underline underline-offset-4";

const ANSWERS: { id: string; title: string; body: React.ReactNode }[] = [
    {
        id: "delivery",
        title: "Delivery",
        body: (
            <p>
                Delivery is included in the price, and we deliver to the UK and
                the US. Everything is printed to order, so allow time for
                printing as well as delivery. The link in your confirmation
                email shows where your order is.
            </p>
        ),
    },
    {
        id: "returns",
        title: "Faulty items and returns",
        body: (
            <p>
                If your order arrives damaged, faulty or wrong, tell us within
                30 days for a free reprint or a refund. A photo of the problem
                helps. Each item is made just for you, so we can&apos;t take it
                back if you change your mind. This doesn&apos;t affect your
                legal rights.
            </p>
        ),
    },
    {
        id: "sizing",
        title: "Sizing",
        body: (
            <>
                <p className="mb-3">
                    T-shirts, hoodies and sweatshirts are unisex. Measure around
                    the fullest part of your chest.
                </p>
                <SizeTable />
            </>
        ),
    },
    {
        id: "orders",
        title: "A problem with an order",
        body: (
            <p>
                Send us a message with the email address you ordered with, or
                write to{" "}
                <a className={link} href={`mailto:${SUPPORT_EMAIL}`}>
                    {SUPPORT_EMAIL}
                </a>
                . Telling us what went wrong, with a photo if you can, helps us
                fix it faster.
            </p>
        ),
    },
    {
        id: "designs",
        title: "What we can't print",
        body: (
            <p>
                We can&apos;t print brands, logos, famous characters or explicit
                images. If your idea is turned down, try describing it without
                the name.
            </p>
        ),
    },
];

export default function SupportPage() {
    return (
        <div className="grid w-full gap-12 text-left lg:grid-cols-[1fr_380px] lg:gap-16">
            <div>
                <h1 className="mb-6 text-[32px] font-semibold tracking-[-0.045em] md:text-5xl">
                    Help
                </h1>
                {ANSWERS.map(({ id, title, body }) => (
                    <section
                        key={id}
                        id={id}
                        aria-labelledby={`${id}-title`}
                        className="border-t border-line py-6"
                    >
                        <h2 id={`${id}-title`} className="mb-2 font-medium">
                            {title}
                        </h2>
                        <div className="max-w-[60ch] text-[15px] leading-relaxed text-muted-foreground">
                            {body}
                        </div>
                    </section>
                ))}
            </div>
            <section
                aria-labelledby="contact-title"
                className="h-fit rounded-xl border border-line bg-card p-5 md:p-6 lg:sticky lg:top-24"
            >
                <h2
                    id="contact-title"
                    className="mb-5 text-lg font-semibold tracking-[-0.02em]"
                >
                    Contact us
                </h2>
                <ContactForm />
            </section>
        </div>
    );
}
