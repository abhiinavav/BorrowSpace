import { Router } from "express";
import { body, param } from "express-validator";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import * as c from "../controllers/messageController.js";

const router = Router();
router.use(protect);
router.get("/", c.conversations);
router.get("/:userId", validate(param("userId").isMongoId()), c.history);
router.post(
  "/:userId",
  validate(
    param("userId").isMongoId(),
    body("text").isString().trim().isLength({ min: 1, max: 1000 }),
  ),
  c.send,
);
export default router;
