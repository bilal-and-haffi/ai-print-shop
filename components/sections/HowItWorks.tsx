const STEPS = [
    {
        title: "Describe it",
        text: "A sentence is enough. Add a style, or remove the background.",
    },
    {
        title: "See it on the product",
        text: "Choose the product and size, then move the design until it looks right.",
    },
    {
        title: "We print and deliver it",
        text: "Each item is printed to order. Delivery is included in the price.",
    },
];

export function HowItWorks() {
    return (
        <section aria-labelledby="how-title" className="frame border-b">
            <h2
                id="how-title"
                className="border-b border-line px-4 py-8 text-2xl font-semibold tracking-[-0.04em] md:px-6 md:py-12 md:text-[32px]"
            >
                How it works
            </h2>
            <ol className="cells md:grid-cols-3">
                {STEPS.map(({ title, text }, index) => (
                    <li key={title} className="px-4 py-7 md:px-6 md:py-10">
                        <span
                            aria-hidden
                            className="mb-5 grid h-8 w-8 place-items-center rounded-full border border-line text-sm tabular-nums"
                        >
                            {index + 1}
                        </span>
                        <h3 className="font-medium">{title}</h3>
                        <p className="mt-1.5 max-w-[42ch] text-[15px] leading-relaxed text-muted-foreground">
                            {text}
                        </p>
                    </li>
                ))}
            </ol>
        </section>
    );
}
