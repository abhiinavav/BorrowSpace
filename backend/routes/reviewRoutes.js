import { Router } from "express";
import { body } from "express-validator";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import { createReview } from "../controllers/reviewController.js";

const router = Router();
router.post(
  "/:id/review",
  protect,
  validate(
    body("rating").isInt({ min: 1, max: 5 }).toInt(),
    body("text").isString().trim().isLength({ min: 3, max: 500 }),
  ),
  createReview,
);
export default router;
