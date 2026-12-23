import BorrowRequest from "../models/BorrowRequest.js";
import Listing from "../models/Listing.js";
import User from "../models/User.js";
import { HttpError } from "../utils/apiResponse.js";
import { notify } from "./notificationService.js";

const parties = (r) => [
  String(r.owner?._id ?? r.owner),
  String(r.borrower?._id ?? r.borrower),
];
const otherParty = (r, uid) => parties(r).find((p) => p !== uid);
const title = async (r) =>
  (await Listing.findById(r.listing, "title"))?.title ?? "your item";

// Only the two participants, or an admin, may see an exchange and its meetup details.
export async function getTransaction(id, uid) {
  const r = await BorrowRequest.findById(id)
    .populate("listing", "title")
    .populate("owner borrower", "name");
  if (!r) throw new HttpError(404, "Exchange not found");
  if (
    !parties(r).includes(uid) &&
    (await User.findById(uid, "role"))?.role !== "admin"
  )
    throw new HttpError(404, "Exchange not found");
  return r;
}

// Any change bumps the version and clears both confirmations, so people only agree to what they have seen.
export async function proposeMeetup(id, uid, m) {
  const r = await BorrowRequest.findById(id);
  if (!r || !parties(r).includes(uid))
    throw new HttpError(404, "Exchange not found");
  if (r.status !== "Approved")
    throw new HttpError(
      409,
      "Meetups can be arranged after approval and before handover",
    );
  const day = m.at.toISOString().slice(0, 10); // UTC day, like booking dates
  if (m.at <= new Date() || day < r.start || day > r.end)
    throw new HttpError(400, "Choose a future time within the booked dates");
  const updated = await BorrowRequest.findOneAndUpdate(
    { _id: id, status: "Approved" },
    {
      $set: {
        "meetup.place": m.place,
        "meetup.address": m.address ?? "",
        "meetup.lat": m.lat ?? null,
        "meetup.lng": m.lng ?? null,
        "meetup.at": m.at,
        "meetup.proposedBy": uid,
        "meetup.confirmedBy": [],
      },
      $inc: { "meetup.version": 1 },
    },
    { returnDocument: "after" },
  );
  if (!updated)
    throw new HttpError(
      409,
      "Meetups can be arranged after approval and before handover",
    );
  await notify(
    otherParty(r, uid),
    "meetup.proposed",
    `A meetup at ${m.place} was proposed for ${await title(r)}. Please review it`,
  );
  return updated;
}

export async function confirmMeetup(id, uid, version) {
  const before = await BorrowRequest.findById(id, "owner borrower listing");
  if (!before || !parties(before).includes(uid))
    throw new HttpError(404, "Exchange not found");
  const r = await BorrowRequest.findOneAndUpdate(
    { _id: id, status: "Approved", "meetup.version": version },
    { $addToSet: { "meetup.confirmedBy": uid } },
    { returnDocument: "after" },
  );
  if (!r)
    throw new HttpError(
      409,
      "The meetup details changed or are not available. Review the latest details",
    );
  const both = r.meetup.confirmedBy.length === 2,
    t = await title(r);
  if (both)
    await Promise.all(
      parties(r).map((p) =>
        notify(p, "meetup.agreed", `The meetup for ${t} is agreed`),
      ),
    );
  else
    await notify(
      otherParty(r, uid),
      "meetup.confirmed",
      `The meetup for ${t} was confirmed by the other person. Confirm it to agree`,
    );
  return r;
}
