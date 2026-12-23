import { Router } from "express";
import { body } from "express-validator";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import * as c from "../controllers/borrowController.js";

const router = Router();
router.use(protect);
const date = (n) =>
  body(n)
    .isDate({ format: "YYYY-MM-DD", strictMode: true })
    .withMessage("must be a YYYY-MM-DD date");
router.post(
  "/",
  validate(
    body("listing").isMongoId(),
    date("start"),
    date("end"),
    body("message").optional().isString().isLength({ max: 500 }),
  ),
  c.create,
);
router.get("/sent", c.sent);
router.get("/received", c.received);
router.patch("/:id/approve", c.approve);
router.patch("/:id/reject", c.reject);
router.patch("/:id/cancel", c.cancel);
export default router;
