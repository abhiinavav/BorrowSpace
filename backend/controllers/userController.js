import mongoose from "mongoose";
import { matchedData } from "express-validator";
import User from "../models/User.js";
import Review from "../models/Review.js";
import BorrowRequest from "../models/BorrowRequest.js";
import FriendRequest from "../models/FriendRequest.js";
import { HttpError } from "../utils/apiResponse.js";
import { pairKey } from "../utils/pairKey.js";

// Public profile: never includes email, and "location" is only the general place the person entered.
export async function getProfile(req, res) {
  const id = req.params.id,
    me = res.locals.uid;
  const u = await User.findById(
    id,
    "name username location bio createdAt status",
  );
  if (!u || u.status !== "active") throw new HttpError(404, "User not found");
  const [rating, lent, borrowed, rel] = await Promise.all([
    Review.aggregate([
      { $match: { subject: new mongoose.Types.ObjectId(id) } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
    BorrowRequest.countDocuments({ owner: id, status: "Returned" }),
    BorrowRequest.countDocuments({ borrower: id, status: "Returned" }),
    id === me
      ? null
      : FriendRequest.findOne({
          pair: pairKey(id, me),
          status: { $in: ["pending", "accepted"] },
        }),
  ]);
  const friendship =
    id === me
      ? "self"
      : !rel
        ? "none"
        : rel.status === "accepted"
          ? "friends"
          : String(rel.from) === me
            ? "outgoing"
            : "incoming";
  res.json({
    _id: u._id,
    name: u.name,
    username: u.username ?? null,
    location: u.location,
    bio: u.bio ?? "",
    memberSince: u.createdAt,
    rating: rating[0] ? Math.round(rating[0].avg * 10) / 10 : null,
    reviewCount: rating[0]?.count ?? 0,
    itemsLent: lent,
    itemsBorrowed: borrowed,
    completedExchanges: lent + borrowed,
    friendship,
    requestId: rel && friendship !== "friends" ? rel._id : undefined,
  });
}
export async function searchUsers(req, res) {
  const { q, page = 1, limit = 8 } = matchedData(req, { locations: ["query"] });
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const filter = {
    status: "active",
    _id: { $ne: res.locals.uid },
    $or: [{ name: rx }, { username: rx }],
  }; // suspended people never appear
  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ name: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("name username location"),
    User.countDocuments(filter),
  ]);
  const stats = new Map(
    (
      await Review.aggregate([
        { $match: { subject: { $in: users.map((u) => u._id) } } },
        {
          $group: {
            _id: "$subject",
            avg: { $avg: "$rating" },
            count: { $sum: 1 },
          },
        },
      ])
    ).map((x) => [String(x._id), x]),
  );
  res.json({
    total,
    page,
    items: users.map((u) => ({
      _id: u._id,
      name: u.name,
      username: u.username ?? null,
      location: u.location,
      rating: stats.has(String(u._id))
        ? Math.round(stats.get(String(u._id)).avg * 10) / 10
        : null,
      reviewCount: stats.get(String(u._id))?.count ?? 0,
    })),
  });
}
export async function updateMe(req, res) {
  res.json(
    await User.findByIdAndUpdate(res.locals.uid, matchedData(req), {
      returnDocument: "after",
      runValidators: true,
    }),
  );
}
