import { printifyFetch } from "../client";

export async function getShippingData({
    blueprint_id,
    print_provider_id,
}: {
    blueprint_id: number;
    print_provider_id: number;
}) {
    return printifyFetch<any>(
        `/v1/catalog/blueprints/${blueprint_id}/print_providers/${print_provider_id}/shipping.json`,
        { revalidate: 60 * 60 * 6 },
    );
}
