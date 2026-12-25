jest.mock("@/db/client", () => ({ client: {}, dbClient: {} }));
jest.mock("@/lib/env/server", () => ({
    envServer: { SHOP_ID: "111", VERCEL_ENV: "production" },
}));

import { envServer } from "@/lib/env/server";
import { getCacheKey } from "./printifyProduct";

describe("getCacheKey", () => {
    it("keeps production's existing rows and separates every other shop", () => {
        expect(getCacheKey("img_1")).toBe("img_1");

        envServer.VERCEL_ENV = "preview";
        envServer.SHOP_ID = "222";
        expect(getCacheKey("img_1")).toBe("shop-222:img_1");
    });
});
