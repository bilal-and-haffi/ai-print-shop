import Link from "next/link";
import { TipsSheet } from "./TipsSheet";

const linkClass =
    "flex min-h-11 min-w-11 items-center justify-end text-[15px] hover:text-white";

export function SiteHeader() {
    return (
        <header className="sticky top-0 z-40 w-full border-b border-glass-line bg-glass-solid backdrop-blur-xl">
            <div className="flex items-center justify-between px-5 py-2 md:px-8">
                <Link className={`${linkClass} font-bold`} href="/">
                    AI Print Shop
                </Link>
                <div className="flex gap-4 font-semibold md:gap-8">
                    <TipsSheet />
                    <Link className={linkClass} href="/support">
                        Help
                    </Link>
                </div>
            </div>
        </header>
    );
}
