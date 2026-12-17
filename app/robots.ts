import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: "*",
            allow: ["/", "/create", "/support"],
            disallow: [
                "/api/",
                "/checkout",
                "/image/",
                "/product/",
                "/payment/",
            ],
        },
    };
}
