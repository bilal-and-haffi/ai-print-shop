import Link from "next/link";

const SUPPORT_EMAIL = "customer-service@ai-print-shop.com";
const linkClass = "flex min-h-11 items-center hover:text-foreground";

export function SiteFooter() {
    return (
        <footer className="mt-auto w-full border-t border-glass-line bg-background text-sm text-muted-foreground">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-x-8 px-5 py-3 md:flex-row">
                <a
                    className={`${linkClass} underline underline-offset-4`}
                    href={`mailto:${SUPPORT_EMAIL}`}
                >
                    {SUPPORT_EMAIL}
                </a>
                <nav aria-label="Footer" className="flex gap-6">
                    <Link className={linkClass} href="/">
                        AI Print Shop
                    </Link>
                    <Link className={linkClass} href="/support">
                        Help
                    </Link>
                </nav>
            </div>
        </footer>
    );
}
