// Prints small copies of the E2E screenshots to the CI log as base64, so an
// agent that cannot download artifacts can still look at them.
// Read them back with scripts/get-e2e-screenshots.sh.
import { existsSync, readdirSync } from "node:fs";
import sharp from "sharp";

const DIR = "e2e-screenshots";
const WIDTH = 300;
const HEIGHT = 611;
const GAP = 10;
const COLUMNS = 4;

const files = existsSync(DIR)
    ? readdirSync(DIR)
          .filter((file) => file.endsWith(".png"))
          .sort()
    : [];

const groups = new Map();
for (const file of files) {
    const group = file.split("-")[0];
    groups.set(group, [...(groups.get(group) ?? []), file]);
}

for (const [group, names] of groups) {
    const rows = Math.ceil(names.length / COLUMNS);
    const tiles = await Promise.all(
        names.map(async (name, index) => ({
            input: await sharp(`${DIR}/${name}`)
                .resize(WIDTH, HEIGHT, { fit: "contain", background: "#888" })
                .toBuffer(),
            left: (index % COLUMNS) * (WIDTH + GAP),
            top: Math.floor(index / COLUMNS) * (HEIGHT + GAP),
        })),
    );
    const sheet = await sharp({
        create: {
            width: COLUMNS * (WIDTH + GAP),
            height: rows * (HEIGHT + GAP),
            channels: 3,
            background: "#888",
        },
    })
        .composite(tiles)
        .jpeg({ quality: 60 })
        .toBuffer();
    console.log(`Sheet ${group}: ${names.join(", ")}`);
    for (const chunk of sheet.toString("base64").match(/.{1,4000}/g)) {
        console.log(`E2E-SHEET ${group} ${chunk}`);
    }
}
