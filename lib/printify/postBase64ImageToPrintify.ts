import { PrintifyImageResponse } from "@/interfaces/PrintifyTypes";
import { printifyFetch } from "./client";

export async function postBase64ImageToPrintify(
    base64ImageContents: string,
    fileName: string,
): Promise<PrintifyImageResponse> {
    const imageData = await printifyFetch<PrintifyImageResponse>(
        "/v1/uploads/images.json",
        {
            method: "POST",
            body: { file_name: fileName, contents: base64ImageContents },
        },
    );
    console.log({ msg: "Uploaded image to Printify", id: imageData.id });
    return imageData;
}
