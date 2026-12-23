import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { uploadImage as parse } from "../middleware/uploadMiddleware.js";
import { uploadImage } from "../services/cloudinaryService.js";
import { HttpError } from "../utils/apiResponse.js";

const router = Router();
router.post("/", protect, parse, async (req, res) => {
  if (!req.file)
    throw new HttpError(400, "Attach an image in the 'image' field");
  res.status(201).json({ url: await uploadImage(req.file.buffer, "listings") });
});
export default router;
