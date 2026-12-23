import multer from "multer";
import { HttpError } from "../utils/apiResponse.js";

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    cb(
      ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)
        ? null
        : new HttpError(400, "Only JPEG, PNG or WebP images are allowed"),
      true,
    ),
}).single("image");
