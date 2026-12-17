import { headers } from "next/headers";

export async function getServerCountry(): Promise<string> {
    const headerList = await headers();
    return headerList.get("x-vercel-ip-country") || "GB";
}
