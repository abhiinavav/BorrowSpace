import { matchedData } from "express-validator";
import BorrowRequest from "../models/BorrowRequest.js";
import Review from "../models/Review.js";
import { HttpError } from "../utils/apiResponse.js";

export async function createReview(req, res) {
  const uid = res.locals.uid;
  const r = await BorrowRequest.findById(req.params.id);
  if (!r || ![String(r.owner), String(r.borrower)].includes(uid))
    throw new HttpError(404, "Exchange not found");
  if (r.status !== "Returned")
    throw new HttpError(409, "You can review after the item is returned");
  const subject = String(r.owner) === uid ? r.borrower : r.owner;
  res
    .status(201)
    .json(
      await Review.create({
        ...matchedData(req),
        request: r._id,
        author: uid,
        subject,
      }),
    );
}
