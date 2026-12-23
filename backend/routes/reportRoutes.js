import { Router } from "express";
import { body } from "express-validator";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import { categories } from "../models/Report.js";
import * as c from "../controllers/reportController.js";

const router = Router();
router.use(protect);
router.post(
  "/",
  validate(
    body("targetType").isIn(["listing", "user", "request"]),
    body("target").isMongoId(),
    body("category").isIn(categories),
    body("description").isString().trim().isLength({ min: 10, max: 1000 }),
  ),
  c.createReport,
);
router.get("/mine", c.myReports);
export default router;
