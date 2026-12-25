/** Page address for visitor counts: drops the query and hash, which can hold payment secrets and image links. */
export function analyticsUrl(url: string): string {
    return url.split(/[?#]/)[0].replace(/\/image\/[^/]+/, "/image/[imageId]");
}
