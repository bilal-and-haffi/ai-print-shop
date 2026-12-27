import { CreditCard, ShieldCheck, Truck } from "lucide-react";

export const DELIVERY_PROMISE = {
    icon: Truck,
    title: "Delivery included",
    text: "Printed to order for you, then sent with a tracking link.",
};
export const FAULT_PROMISE = {
    icon: ShieldCheck,
    title: "Put right if it arrives faulty",
    text: "Tell us within 30 days for a free reprint or refund.",
};
const PAYMENT_PROMISE = {
    icon: CreditCard,
    title: "Secure payment",
    text: "Checkout is handled by Stripe. We never see your card details.",
};

export function PromiseText({
    icon: Icon,
    title,
    text,
}: typeof DELIVERY_PROMISE) {
    return (
        <>
            <Icon
                aria-hidden
                className="mt-0.5 h-5 w-5 flex-none"
                strokeWidth={1.5}
            />
            <div className="text-sm leading-relaxed">
                <p className="font-medium">{title}</p>
                <p className="text-muted-foreground">{text}</p>
            </div>
        </>
    );
}

/** What we promise every customer, at the foot of the home page. */
export function Promises() {
    return (
        <section aria-label="Our promises" className="frame">
            <ul className="cells md:grid-cols-3">
                {[DELIVERY_PROMISE, FAULT_PROMISE, PAYMENT_PROMISE].map(
                    (promise) => (
                        <li
                            key={promise.title}
                            className="flex gap-3 px-4 py-6 md:px-6 md:py-10"
                        >
                            <PromiseText {...promise} />
                        </li>
                    ),
                )}
            </ul>
        </section>
    );
}
