"use client";

// Asks our own API, which reads Vercel's x-vercel-ip-country header.
export async function getCountryFromIpAddress(): Promise<string> {
    try {
        const response = await fetch("/api/country");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const { country } = await response.json();
        return country || "GB";
    } catch (error) {
        console.error({ error, msg: "Failed to get country so returning GB" });
        return "GB";
    }
}
