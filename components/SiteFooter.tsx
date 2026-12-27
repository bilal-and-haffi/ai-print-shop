import Link from "next/link";
import { Logo } from "./Logo";

export const SUPPORT_EMAIL = "customer-service@ai-print-shop.com";
const linkClass =
    "flex min-h-11 items-center transition-colors hover:text-foreground";

export function SiteFooter() {
    return (
        <footer className="mt-auto w-full border-t border-line bg-background text-sm text-muted-foreground">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-x-8 gap-y-2 px-4 py-6 md:flex-row md:items-center md:justify-between md:px-6">
                <Logo className="text-foreground" />
                <nav
                    aria-label="Footer"
                    className="flex flex-wrap gap-x-6 md:justify-end"
                >
                    <Link className={linkClass} href="/support#delivery">
                        Delivery
                    </Link>
                    <Link className={linkClass} href="/support#returns">
                        Returns
                    </Link>
                    <Link className={linkClass} href="/support">
                        Help
                    </Link>
                    <a className={linkClass} href={`mailto:${SUPPORT_EMAIL}`}>
                        {SUPPORT_EMAIL}
                    </a>
                </nav>
            </div>
        </footer>
    );
}
