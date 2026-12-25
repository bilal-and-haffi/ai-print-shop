const HTML_ESCAPES: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
};

const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);

/**
 * Plain HTML rather than a React template: Resend needs @react-email/render
 * for React, which pulls in packages with high severity advisories.
 */
export function orderConfirmationEmailHtml({
    firstName,
    printifyConnectUrl,
}: {
    firstName: string;
    printifyConnectUrl: string;
}): string {
    return `<div>
    <p>Hi ${escapeHtml(firstName)},</p>
    <p>Your order has been confirmed!</p>
    <p>Thank you for shopping with AI Print Shop :)</p>
    <p>Links:</p>
    <ul>
        <li><a href="${escapeHtml(printifyConnectUrl)}">Track order</a></li>
        <li><a href="https://www.ai-print-shop.com/">Continue shopping</a></li>
        <li><a href="mailto:customer-service@ai-print-shop.com">Email us</a></li>
        <li><a href="https://www.ai-print-shop.com/support">Leave feedback</a></li>
    </ul>
</div>`;
}
