import { HttpError } from "../utils/apiResponse.js";
import { cloudinaryConfigured, getCloudinary } from "../config/cloudinary.js";

// The declared MIME type is client-controlled, so check the file's real signature too.
export function isRealImage(b) {
  return (
    (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || // JPEG
    b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" || // PNG
    (b.subarray(0, 4).toString() === "RIFF" &&
      b.subarray(8, 12).toString() === "WEBP")
  );
}
export async function uploadImage(buffer, folder) {
  if (!isRealImage(buffer))
    throw new HttpError(
      400,
      "That file is not a valid JPEG, PNG or WebP image",
    );
  if (!cloudinaryConfigured())
    throw new HttpError(503, "Image uploads are not configured on this server");
  try {
    return await new Promise((resolve, reject) =>
      getCloudinary()
        .uploader.upload_stream(
          {
            folder: `borrowspace/${folder}`,
            resource_type: "image",
            transformation: [
              {
                width: 1600,
                crop: "limit",
                quality: "auto",
                fetch_format: "auto",
              },
            ],
          },
          (err, result) => (err ? reject(err) : resolve(result.secure_url)),
        )
        .end(buffer),
    );
  } catch (e) {
    console.error("Cloudinary upload failed:", e.message);
    throw new HttpError(502, "Image upload failed. Please try again");
  }
}
