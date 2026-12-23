import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { body } from "express-validator";
import { validate } from "../middleware/validate.js";
import * as c from "../controllers/transactionController.js";

const router = Router();
router.use(protect);
const meetup = [
  body("place").isString().trim().isLength({ min: 2, max: 100 }),
  body("address").optional().isString().trim().isLength({ max: 200 }),
  body("lat").optional().isFloat({ min: -90, max: 90 }).toFloat(),
  body("lng").optional().isFloat({ min: -180, max: 180 }).toFloat(),
  body("lng")
    .custom((v, { req }) => (v === undefined) === (req.body.lat === undefined))
    .withMessage("send both lat and lng, or neither"),
  body("at").isISO8601({ strict: true }).toDate(),
];
router.get("/:id", c.getOne);
router.get("/:id/conditions", c.listConditions);
router.post(
  "/:id/conditions",
  validate(
    body("phase").isIn(["handover", "return"]),
    body("description").isString().trim().isLength({ min: 3, max: 1000 }),
    body("damage").optional().isString().trim().isLength({ max: 500 }),
    body("photos").optional().isArray({ max: 5 }),
    body("photos.*")
      .custom((u) => {
        const x = new URL(u);
        return x.protocol === "https:" && x.hostname === "res.cloudinary.com";
      })
      .withMessage("must be an uploaded image URL"),
  ),
  c.addCondition,
);
router.put("/:id/meetup", validate(...meetup), c.proposeMeetup);
router.post(
  "/:id/meetup/confirm",
  validate(body("version").isInt({ min: 1 }).toInt()),
  c.confirmMeetup,
);
router.patch("/:id/handover", c.handover);
router.patch("/:id/return-request", c.returnRequest);
router.patch("/:id/confirm-return", c.confirmReturn);
export default router;
