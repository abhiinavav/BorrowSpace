import { matchedData } from "express-validator";
import Report from "../models/Report.js";
import Listing from "../models/Listing.js";
import User from "../models/User.js";
import BorrowRequest from "../models/BorrowRequest.js";
import { HttpError } from "../utils/apiResponse.js";

export async function createReport(req, res) {
  const uid = res.locals.uid,
    d = matchedData(req);
  if (d.targetType === "user" && d.target === uid)
    throw new HttpError(400, "You can't report yourself");
  const found =
    d.targetType === "listing"
      ? await Listing.exists({ _id: d.target })
      : d.targetType === "user"
        ? await User.exists({ _id: d.target })
        : await BorrowRequest.exists({
            _id: d.target,
            $or: [{ owner: uid }, { borrower: uid }],
          }); // disputes: participants only
  if (!found) throw new HttpError(404, "Nothing to report was found");
  res.status(201).json(await Report.create({ ...d, reporter: uid }));
}
export const myReports = async (_req, res) => {
  res.json(
    await Report.find({ reporter: res.locals.uid })
      .sort({ createdAt: -1 })
      .limit(50),
  );
};
