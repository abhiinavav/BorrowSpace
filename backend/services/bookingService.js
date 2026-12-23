import mongoose from "mongoose";
import { HttpError } from "../utils/apiResponse.js";
import BorrowRequest from "../models/BorrowRequest.js";
import Listing from "../models/Listing.js";
import Reservation from "../models/Reservation.js";
import { notify } from "./notificationService.js";

// Dates are UTC calendar days (YYYY-MM-DD). Start and end are both booked.
export const today = () => new Date().toISOString().slice(0, 10);
export function daysBetween(start, end) {
  const out = [];
  for (
    let t = Date.parse(start);
    t <= Date.parse(end) && out.length <= 60;
    t += 864e5
  )
    out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

export async function createRequest(uid, { listing, start, end, message }) {
  const item = await Listing.findOne({ _id: listing, status: "Active" });
  if (!item) throw new HttpError(404, "Item unavailable");
  if (String(item.owner) === uid)
    throw new HttpError(400, "You can't borrow your own item");
  const days = daysBetween(start, end);
  if (start < today() || !days.length)
    throw new HttpError(400, "Choose valid future dates");
  if (days.length > item.maxDays)
    throw new HttpError(400, `Maximum is ${item.maxDays} days`);
  if (await Reservation.exists({ listing: item._id, day: { $in: days } }))
    throw new HttpError(409, "Those dates are booked");
  const request = await BorrowRequest.create({
    listing,
    start,
    end,
    message,
    owner: item.owner,
    borrower: uid,
    history: [{ status: "Pending", by: uid, at: new Date() }],
  });
  await notify(
    item.owner,
    "request.new",
    `New borrowing request for ${item.title}`,
  );
  return request;
}

// action: [who may do it, required status, next status]
const moves = {
  approve: ["owner", "Pending", "Approved"],
  reject: ["owner", "Pending", "Rejected"],
  cancel: ["borrower", "Pending", "Cancelled"],
  handover: ["owner", "Approved", "Handed Over"],
  "return-request": ["borrower", "Handed Over", "Return Requested"],
  "confirm-return": ["owner", "Return Requested", "Returned"],
};

export async function transition(id, action, uid) {
  const [who, from, to] = moves[action];
  // Either side may also cancel an approved booking before handover.
  const allowed =
    action === "cancel"
      ? {
          $or: [
            { borrower: uid, status: { $in: ["Pending", "Approved"] } },
            { owner: uid, status: "Approved" },
          ],
        }
      : { [who]: uid, status: from };
  let result;
  await mongoose.connection.transaction(async (session) => {
    const r = await BorrowRequest.findOneAndUpdate(
      { _id: id, ...allowed },
      {
        status: to,
        $push: { history: { status: to, by: uid, at: new Date() } },
      },
      { returnDocument: "after", session },
    );
    if (!r) throw new HttpError(409, "Not allowed in the current state");
    result = r;
    if (action === "approve" || action === "handover") {
      // Writing the listing makes competing transactions conflict instead of both succeeding.
      const listing = await Listing.findOneAndUpdate(
        { _id: r.listing, ...(action === "approve" && { status: "Active" }) },
        { $inc: { rev: 1 } },
        { session },
      );
      if (!listing) throw new HttpError(409, "Listing is not active");
    }
    if (action === "approve") {
      if (r.start < today()) throw new HttpError(400, "Start date has passed");
      await Reservation.insertMany(
        daysBetween(r.start, r.end).map((day) => ({
          listing: r.listing,
          request: r._id,
          day,
        })),
        { session },
      );
    }
    if (action === "handover") {
      if (r.meetup?.confirmedBy?.length !== 2)
        throw new HttpError(
          409,
          "Both people must confirm the meetup before handover",
        );
      if (today() < r.start || today() > r.end)
        throw new HttpError(
          409,
          "Handover is only possible during the booked dates",
        );
      if (
        await BorrowRequest.exists({
          _id: { $ne: r._id },
          listing: r.listing,
          status: { $in: ["Handed Over", "Return Requested"] },
        }).session(session)
      )
        throw new HttpError(409, "The item has not been returned yet");
    }
    if (action === "cancel")
      await Reservation.deleteMany({ request: r._id }, { session });
    if (action === "confirm-return")
      await Reservation.deleteMany(
        { request: r._id, day: { $gt: today() } },
        { session },
      );
  });
  const title =
    (await Listing.findById(result.listing, "title"))?.title ?? "your item";
  const text = {
    approve: "was approved",
    reject: "was declined",
    cancel: "was cancelled",
    handover: "was handed over",
    "return-request": "is ready to be returned",
    "confirm-return": "was returned. You can now leave a review",
  }[action];
  await notify(
    String(result.owner) === uid ? result.borrower : result.owner,
    `request.${action}`,
    `The request for ${title} ${text}`,
  );
  return result;
}

export async function updateListing(id, uid, data) {
  let item;
  await mongoose.connection.transaction(async (session) => {
    item = await Listing.findOneAndUpdate(
      { _id: id, owner: uid, status: { $ne: "Removed" } },
      { ...data, $inc: { rev: 1 } },
      { returnDocument: "after", runValidators: true, session },
    );
    if (!item) throw new HttpError(404, "Listing not found");
    if (
      data.status === "Archived" &&
      (await BorrowRequest.exists({
        listing: id,
        status: { $in: ["Approved", "Handed Over", "Return Requested"] },
      }).session(session))
    )
      throw new HttpError(
        409,
        "Finish or cancel active bookings before archiving",
      );
  });
  return item;
}
