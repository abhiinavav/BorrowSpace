import { Router } from "express";
import { body, query } from "express-validator";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import * as c from "../controllers/listingController.js";

const router = Router();
const field = (n, optional) => (optional ? body(n).optional() : body(n));
const text = (n, min, max, opt) =>
  field(n, opt)
    .isString()
    .trim()
    .isLength({ min, max })
    .withMessage(`must be ${min}-${max} characters`);
const rules = (opt) => [
  text("title", 3, 100, opt),
  text("description", 10, 2000, opt),
  text("category", 2, 40, opt),
  text("location", 2, 120, opt),
  field("condition", opt).isIn(["New", "Like New", "Good", "Fair"]),
  field("images", true).isArray({ max: 5 }),
  body("images.*")
    .custom((u) => {
      const x = new URL(u);
      return x.protocol === "https:" && x.hostname === "res.cloudinary.com";
    })
    .withMessage("must be an uploaded image URL"),
  field("maxDays", opt).isInt({ min: 1, max: 60 }).toInt(),
];
router.get(
  "/",
  validate(
    query("search").optional().isString().isLength({ max: 60 }),
    query("category").optional().isString(),
    query("condition").optional().isString(),
    query("sort").optional().isIn(["newest", "oldest", "title"]),
    query("page").optional().isInt({ min: 1 }).toInt(),
  ),
  c.getListings,
);
router.get("/mine", protect, c.getMyListings);
router.get("/:id", c.getListing);
router.get("/:id/availability", c.getAvailability);
router.post("/", protect, validate(...rules(false)), c.createListing);
router.patch(
  "/:id",
  protect,
  validate(
    ...rules(true),
    body("status").optional().isIn(["Active", "Paused", "Archived"]),
  ),
  c.updateListing,
);
export default router;
