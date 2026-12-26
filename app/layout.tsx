import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import { Toaster } from "@/components/ui/toaster";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const viewport: Viewport = {
    initialScale: 1,
    width: "device-width",
    themeColor: "#0a0f15",
};

export const metadata: Metadata = {
    title: "AI Print Shop",
    applicationName: "AI Print Shop",
    description:
        "Create personalized custom clothes with AI-generated images. Easy to order, print-on-demand T-shirts and apparel.",
    keywords: ["AI", "image", "print", "T-shirt", "clothes"],
};

/** Full-screen pages go straight in here. Others wrap themselves in PageShell. */
export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={`dark ${manrope.variable}`}>
            <body className="min-h-svh overflow-x-clip bg-background font-sans text-foreground antialiased">
                <Toaster />
                {children}
                <SiteAnalytics />
            </body>
        </html>
    );
}
