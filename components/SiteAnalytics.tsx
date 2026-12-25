"use client";

import { Analytics } from "@vercel/analytics/next";
import { analyticsUrl } from "@/lib/analyticsUrl";

/** Anonymous Vercel visitor counts: no cookies, and no ids or queries in URLs. */
export function SiteAnalytics() {
    return (
        <Analytics
            beforeSend={(event) => ({ ...event, url: analyticsUrl(event.url) })}
        />
    );
}
