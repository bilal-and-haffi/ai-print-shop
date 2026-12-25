const limit = jest.fn();
jest.mock("@/db/client", () => ({
    dbClient: {
        select: () => ({ from: () => ({ where: () => ({ limit }) }) }),
    },
}));

import { getPromptFromImageIdOrRemovedBackgroundImageId } from "./image";

describe("getPromptFromImageIdOrRemovedBackgroundImageId", () => {
    it("returns the stored prompt", async () => {
        limit.mockResolvedValue([{ prompt: "Neon tiger" }]);
        await expect(
            getPromptFromImageIdOrRemovedBackgroundImageId("img_1"),
        ).resolves.toBe("Neon tiger");
    });

    it("returns null, not a placeholder, for an unknown image", async () => {
        limit.mockResolvedValue([]);
        await expect(
            getPromptFromImageIdOrRemovedBackgroundImageId("nope"),
        ).resolves.toBeNull();
    });

    it("throws database errors instead of reporting a missing image", async () => {
        limit.mockRejectedValue(new Error("db down"));
        await expect(
            getPromptFromImageIdOrRemovedBackgroundImageId("img_1"),
        ).rejects.toThrow("db down");
    });
});
