import Link from "next/link";
import { Logo } from "./Logo";

const linkClass =
    "min-h-11 items-center px-3 text-sm text-muted-foreground transition-colors hover:text-foreground";

export function SiteHeader() {
    return (
        <header className="sticky top-0 z-30 w-full border-b border-line bg-background/80 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 md:px-6">
                <Logo />
                <nav aria-label="Main" className="-mr-3 flex">
                    <Link
                        className={`${linkClass} hidden sm:flex`}
                        href="/#examples"
                    >
                        Gift ideas
                    </Link>
                    <Link
                        className={`${linkClass} hidden sm:flex`}
                        href="/#products"
                    >
                        Products
                    </Link>
                    <Link className={`${linkClass} flex`} href="/support">
                        Help
                    </Link>
                </nav>
            </div>
        </header>
    );
}
