import { Router } from "express";
import { param } from "express-validator";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import * as c from "../controllers/wishlistController.js";

const router = Router();
router.use(protect);
router.get("/", c.list);
router.post("/:listingId", validate(param("listingId").isMongoId()), c.add);
router.delete(
  "/:listingId",
  validate(param("listingId").isMongoId()),
  c.remove,
);
export default router;
