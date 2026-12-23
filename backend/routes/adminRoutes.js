import { Router } from "express";
import { body, query } from "express-validator";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/adminMiddleware.js";
import * as c from "../controllers/adminController.js";

const router = Router();
router.use(protect, requireAdmin);
const reason = body("reason")
  .optional()
  .isString()
  .trim()
  .isLength({ max: 300 });
router.get("/dashboard", c.dashboard);
router.get(
  "/users",
  validate(query("search").optional().isString().isLength({ max: 80 })),
  c.listUsers,
);
router.patch(
  "/users/:id/status",
  validate(body("status").isIn(["active", "suspended"]), reason),
  c.setUserStatus,
);
router.get(
  "/listings",
  validate(
    query("status")
      .optional()
      .isIn(["Active", "Paused", "Archived", "Removed"]),
  ),
  c.listListings,
);
router.patch(
  "/listings/:id/moderate",
  validate(body("action").isIn(["remove", "pause", "restore"]), reason),
  c.moderateListing,
);
router.get(
  "/reports",
  validate(
    query("status")
      .optional()
      .isIn(["Open", "Under Review", "Resolved", "Dismissed"]),
  ),
  c.listReports,
);
router.patch(
  "/reports/:id",
  validate(
    body("status").isIn(["Under Review", "Resolved", "Dismissed"]),
    body("resolution")
      .optional()
      .isString()
      .trim()
      .isLength({ min: 3, max: 500 }),
  ),
  c.updateReport,
);
router.get("/audit", c.auditLog);
export default router;
