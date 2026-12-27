import { orderConfirmationEmailHtml } from "./orderConfirmationEmailHtml";

describe("orderConfirmationEmailHtml", () => {
    it("includes the customer's name and tracking link", () => {
        const html = orderConfirmationEmailHtml({
            firstName: "Sam",
            trackingUrl: "https://example.com/track?a=1&b=2",
        });

        expect(html).toContain("Hi Sam,");
        expect(html).toContain('href="https://example.com/track?a=1&amp;b=2"');
    });

    it("leaves tracking out when there is no link yet", () => {
        expect(orderConfirmationEmailHtml({ firstName: "Sam" })).not.toContain(
            "Track order",
        );
    });

    it("escapes HTML in the customer's name", () => {
        const html = orderConfirmationEmailHtml({
            firstName: '<img src="x">',
            trackingUrl: "https://example.com",
        });

        expect(html).not.toContain("<img");
    });
});
