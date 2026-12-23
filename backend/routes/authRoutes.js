import { Router } from "express";
import { body } from "express-validator";
import rateLimit from "express-rate-limit";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import * as c from "../controllers/authController.js";

const router = Router();
const limit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 30,
  skip: () => process.env.NODE_ENV === "test",
});
const text = (n, min, max) =>
  body(n)
    .isString()
    .trim()
    .isLength({ min, max })
    .withMessage(`must be ${min}-${max} characters`);
const creds = [
  body("email")
    .isString()
    .trim()
    .toLowerCase()
    .isEmail()
    .isLength({ max: 160 })
    .withMessage("must be a valid email"),
  body("password")
    .isString()
    .isLength({ min: 8 })
    .custom((p) => Buffer.byteLength(p) <= 72)
    .withMessage("must be 8-72 characters"),
  body("remember").optional().isBoolean().toBoolean(),
];
router.post(
  "/register",
  limit,
  validate(
    ...creds,
    text("name", 2, 80),
    text("location", 2, 120),
    body("acceptTerms")
      .custom((v) => v === true)
      .withMessage("you must accept the terms"),
  ),
  c.register,
);
router.post("/login", limit, validate(...creds), c.login);
router.post("/refresh", c.refresh);
router.post("/logout", c.logout);
router.get("/me", protect, c.me);
export default router;
