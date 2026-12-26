/**
 * Printify keeps a mockup's URL when the design on it moves, so browsers would
 * go on showing the old picture. The placement in the URL makes it a new one.
 */
export function photoUrlForPlacement(
    src: string,
    placement: { position: string; scale: number; x: number; y: number },
): string {
    const { position, scale, x, y } = placement;
    const url = new URL(src);
    url.searchParams.set("placement", [position, scale, x, y].join("_"));
    return url.toString();
}
