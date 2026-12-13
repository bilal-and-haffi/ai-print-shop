import { PrintifyImageResponse } from "@/interfaces/PrintifyTypes";
import { printifyFetch } from "./client";

export async function postUrlImageToPrintify(
    url: string,
    fileName: string,
): Promise<PrintifyImageResponse> {
    const imageData = await printifyFetch<PrintifyImageResponse>(
        "/v1/uploads/images.json",
        { method: "POST", body: { file_name: fileName, url } },
    );
    console.log({ msg: "Uploaded image to Printify", id: imageData.id });
    return imageData;
}
