import { Router } from "express";
import { param, query } from "express-validator";
import rateLimit from "express-rate-limit";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import * as c from "../controllers/friendController.js";

const router = Router();
router.use(protect);
// Per signed-in user, so one account can't spam requests.
const spam = rateLimit({
  windowMs: 60 * 60_000,
  limit: Number(process.env.FRIEND_REQUEST_LIMIT) || 20,
  keyGenerator: (_req, res) => res.locals.uid,
  message: { error: "Too many friend requests. Try again later" },
});
router.get(
  "/",
  validate(query("page").optional().isInt({ min: 1 }).toInt()),
  c.list,
);
router.get("/requests", c.requests);
router.post("/:userId", spam, validate(param("userId").isMongoId()), c.send);
router.patch("/:id/accept", validate(param("id").isMongoId()), c.accept);
router.patch("/:id/decline", validate(param("id").isMongoId()), c.decline);
router.patch("/:id/cancel", validate(param("id").isMongoId()), c.cancel);
router.delete("/:userId", validate(param("userId").isMongoId()), c.remove);
export default router;
