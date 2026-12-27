import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import { Toaster } from "@/components/ui/toaster";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const viewport: Viewport = {
    initialScale: 1,
    width: "device-width",
    themeColor: "#000000",
};

const title = "AI Print Shop: turn an idea into a gift";
const description =
    "Describe an idea and AI creates the design. We print it on clothing, mugs and wall art, with delivery included.";

export const metadata: Metadata = {
    metadataBase: new URL("https://www.ai-print-shop.com"),
    title: { default: title, template: "%s | AI Print Shop" },
    applicationName: "AI Print Shop",
    description,
    openGraph: {
        title,
        description,
        siteName: "AI Print Shop",
        type: "website",
        locale: "en_GB",
    },
    twitter: { card: "summary_large_image" },
};

/** Full-screen pages go straight in here. Others wrap themselves in PageShell. */
export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={`dark ${geist.variable}`}>
            <body className="min-h-svh overflow-x-clip bg-background font-sans text-foreground antialiased">
                <Toaster />
                {children}
                <SiteAnalytics />
            </body>
        </html>
    );
}
