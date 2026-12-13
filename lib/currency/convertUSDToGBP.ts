"use server";
import { getGBPToUSDRate } from "./getGBPToUSDRate";

export async function convertUSDToGBP(usd: number) {
    return usd / (await getGBPToUSDRate());
}
