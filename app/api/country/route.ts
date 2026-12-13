import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Vercel adds the visitor's ISO country code to every request.
export function GET(request: NextRequest) {
    const country = request.headers.get("x-vercel-ip-country") || "GB";
    return NextResponse.json(
        { country },
        { headers: { "Cache-Control": "private, no-store" } },
    );
}
