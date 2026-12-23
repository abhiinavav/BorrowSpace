import Wishlist from "../models/Wishlist.js";
import Listing from "../models/Listing.js";
import { HttpError } from "../utils/apiResponse.js";

export async function list(_req, res) {
  const rows = await Wishlist.find({ user: res.locals.uid })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate({ path: "listing", populate: { path: "owner", select: "name" } });
  res.json(
    rows.map((r) => r.listing).filter((l) => l && l.status === "Active"),
  );
}
export async function add(req, res) {
  if (!(await Listing.exists({ _id: req.params.listingId, status: "Active" })))
    throw new HttpError(404, "Listing not found");
  await Wishlist.updateOne(
    { user: res.locals.uid, listing: req.params.listingId },
    {},
    { upsert: true },
  ); // saving twice is harmless
  res.status(201).json({ saved: true });
}
export async function remove(req, res) {
  await Wishlist.deleteOne({
    user: res.locals.uid,
    listing: req.params.listingId,
  });
  res.status(204).end();
}
