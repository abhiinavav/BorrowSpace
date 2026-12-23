import { Router } from "express";
import { body, query } from "express-validator";
import rateLimit from "express-rate-limit";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import * as c from "../controllers/userController.js";

const router = Router();
router.use(protect);
const searchLimit = rateLimit({
  windowMs: 60_000,
  limit: Number(process.env.USER_SEARCH_LIMIT) || 60,
  keyGenerator: (_req, res) => res.locals.uid,
  message: { error: "Too many searches. Please wait a moment" },
});
router.get(
  "/search",
  searchLimit,
  validate(
    query("q").isString().trim().isLength({ min: 2, max: 40 }),
    query("page").optional().isInt({ min: 1 }).toInt(),
    query("limit").optional().isInt({ min: 1, max: 20 }).toInt(),
  ),
  c.searchUsers,
);
router.patch(
  "/me",
  validate(
    body("name").optional().isString().trim().isLength({ min: 2, max: 80 }),
    body("location")
      .optional()
      .isString()
      .trim()
      .isLength({ min: 2, max: 120 }),
    body("bio").optional().isString().trim().isLength({ max: 200 }),
    body("username")
      .optional()
      .isString()
      .trim()
      .toLowerCase()
      .matches(/^[a-z0-9_]{3,20}$/)
      .withMessage("use 3-20 letters, numbers or underscores"),
  ),
  c.updateMe,
);
router.get("/:id", validate(body().custom(() => true)), c.getProfile);
export default router;
