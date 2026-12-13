"use server";
import { getGBPToUSDRate } from "./getGBPToUSDRate";

export async function convertGBPToUSD(gbp: number) {
    return gbp * (await getGBPToUSDRate());
}
