import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** Header, centred column and footer, for every page that isn't full-screen. */
export function PageShell({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-svh flex-col">
            <SiteHeader />
            <main className="flex w-11/12 max-w-5xl flex-col items-center justify-center space-y-4 self-center py-8 text-center">
                {children}
            </main>
            <SiteFooter />
        </div>
    );
}
