"use client";
import { getCountryFromIpAddress } from "@/lib/country/getCountryFromIpAddress";
import { useEffect } from "react";
import { setNewSearchParamsAndPushRoute } from "../product/setNewSearchParamsAndPushRoute";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { SomethingWrongButton } from "../buttons/SomethingWrongButton";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "../ui/card";
import { PageLoadingSpinner } from "../loading/PageLoadingSpinner";

export function CountrySetter() {
    const searchParams = useSearchParams();
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        let cancelled = false;
        const fetchAndSetCountryCode = async () => {
            const country = await getCountryFromIpAddress();
            if (cancelled) return;
            console.log({ msg: "Setting countryCode", country });
            setNewSearchParamsAndPushRoute({
                name: "country",
                value: country,
                pathname,
                router,
                searchParams,
            });
        };
        fetchAndSetCountryCode();
        return () => {
            cancelled = true;
        };
    }, [pathname, router, searchParams]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Please wait</CardTitle>
                <CardDescription>Fetching country...</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center">
                <PageLoadingSpinner />
            </CardContent>
            <CardFooter>
                <SomethingWrongButton />
            </CardFooter>
        </Card>
    );
}
