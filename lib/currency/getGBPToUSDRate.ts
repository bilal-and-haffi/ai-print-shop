import { envServer } from "@/lib/env/server";

const FALLBACK_GBP_TO_USD = 1.27;

/** GBP->USD rate, cached by Next for 12 hours (free plan: 5k requests/month). */
export async function getGBPToUSDRate(): Promise<number> {
    if (envServer.CI || envServer.VERCEL_ENV !== "production") {
        return FALLBACK_GBP_TO_USD; // avoid burning the monthly quota
    }
    try {
        const endpoint = `https://api.freecurrencyapi.com/v1/latest?apikey=${envServer.FREE_CURRENCY_API_KEY}&currencies=USD&base_currency=GBP`;
        const response = await fetch(endpoint, {
            next: { revalidate: 60 * 60 * 12 },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const rate = Number(data?.data?.USD);
        if (!rate) throw new Error("No USD rate in response");
        return rate;
    } catch (error) {
        console.error({
            msg: "Currency API failed, using fallback rate",
            error,
        });
        return FALLBACK_GBP_TO_USD;
    }
}
