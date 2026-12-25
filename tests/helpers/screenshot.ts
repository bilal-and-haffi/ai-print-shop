import { mkdirSync } from "node:fs";
import { Page } from "@playwright/test";

export const SCREENSHOT_DIR = "e2e-screenshots";

/** Saves what a customer sees. Names sort into flow order: "1-3-product". */
export async function shot(page: Page, name: string) {
    mkdirSync(SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: `${SCREENSHOT_DIR}/${name}.png` });
}
