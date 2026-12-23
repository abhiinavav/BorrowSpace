import { matchedData } from "express-validator";
import Listing from "../models/Listing.js";
import Reservation from "../models/Reservation.js";
import Review from "../models/Review.js";
import { HttpError } from "../utils/apiResponse.js";
import {
  today,
  updateListing as saveListing,
} from "../services/bookingService.js";

const sorts = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  title: { title: 1 },
};

export async function getListings(req, res) {
  const q = matchedData(req, { locations: ["query"] });
  const page = q.page ?? 1;
  const rx =
    q.search &&
    new RegExp(q.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const filter = {
    status: "Active",
    ...(q.category && { category: q.category }),
    ...(q.condition && { condition: q.condition }),
    ...(rx && { $or: [{ title: rx }, { description: rx }, { category: rx }] }),
  };
  const [items, total] = await Promise.all([
    Listing.find(filter)
      .sort(sorts[q.sort ?? "newest"])
      .skip((page - 1) * 12)
      .limit(12)
      .populate("owner", "name"),
    Listing.countDocuments(filter),
  ]);
  res.json({ items, total, page });
}
export const getMyListings = async (_req, res) => {
  res.json(
    await Listing.find({ owner: res.locals.uid })
      .sort({ createdAt: -1 })
      .limit(100),
  );
};
export async function getListing(req, res) {
  const item = await Listing.findOne({
    _id: req.params.id,
    status: "Active",
  }).populate("owner", "name");
  if (!item) throw new HttpError(404, "Listing not found");
  const reviews = await Review.find({ subject: item.owner._id })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate("author", "name");
  res.json({ ...item.toObject(), reviews });
}
export async function getAvailability(req, res) {
  if (!(await Listing.exists({ _id: req.params.id, status: "Active" })))
    throw new HttpError(404, "Listing not found");
  res.json({
    bookedDays: await Reservation.find({
      listing: req.params.id,
      day: { $gte: today() },
    }).distinct("day"),
  });
}
export const createListing = async (req, res) => {
  res
    .status(201)
    .json(await Listing.create({ ...matchedData(req), owner: res.locals.uid }));
};
export const updateListing = async (req, res) => {
  res.json(await saveListing(req.params.id, res.locals.uid, matchedData(req)));
};
