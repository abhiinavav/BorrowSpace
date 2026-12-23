import { matchedData } from "express-validator";
import FriendRequest from "../models/FriendRequest.js";
import User from "../models/User.js";
import { HttpError } from "../utils/apiResponse.js";
import { pairKey } from "../utils/pairKey.js";
import { notify } from "../services/notificationService.js";
import { emitTo } from "../sockets/socketHandler.js";

const card = "name username location status";
const pub = (u) => ({
  _id: u._id,
  name: u.name,
  username: u.username,
  location: u.location,
});
const changed = (...ids) =>
  ids.forEach((i) => emitTo(String(i), "friends:changed", {})); // keeps other sessions in sync

export async function list(req, res) {
  const uid = res.locals.uid,
    page = matchedData(req, { locations: ["query"] }).page ?? 1;
  const filter = { status: "accepted", $or: [{ from: uid }, { to: uid }] };
  const [rows, total] = await Promise.all([
    FriendRequest.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * 20)
      .limit(20)
      .populate("from to", card),
    FriendRequest.countDocuments(filter),
  ]);
  const items = rows
    .map((r) => (String(r.from._id) === uid ? r.to : r.from))
    .filter((u) => u.status === "active")
    .map(pub);
  res.json({ items, total, page });
}
export async function requests(_req, res) {
  const uid = res.locals.uid;
  const [incoming, outgoing] = await Promise.all([
    FriendRequest.find({ to: uid, status: "pending" })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("from", card),
    FriendRequest.find({ from: uid, status: { $in: ["pending", "declined"] } })
      .sort({ updatedAt: -1 })
      .limit(50)
      .populate("to", card),
  ]);
  res.json({
    incoming: incoming
      .filter((r) => r.from?.status === "active")
      .map((r) => ({ _id: r._id, status: r.status, user: pub(r.from) })),
    outgoing: outgoing
      .filter((r) => r.to?.status === "active")
      .map((r) => ({ _id: r._id, status: r.status, user: pub(r.to) })),
  });
}
export async function send(req, res) {
  const to = req.params.userId,
    from = res.locals.uid;
  if (to === from)
    throw new HttpError(400, "You can't send yourself a friend request");
  const target = await User.findById(to, "status");
  if (!target || target.status !== "active")
    throw new HttpError(404, "User not found");
  const existing = await FriendRequest.findOne({
    pair: pairKey(from, to),
    status: { $in: ["pending", "accepted"] },
  });
  if (existing)
    throw new HttpError(
      409,
      existing.status === "accepted"
        ? "You are already friends"
        : String(existing.from) === from
          ? "Request already sent"
          : "They already sent you a request. Accept it instead",
    );
  const fr = await FriendRequest.create({ from, to, pair: pairKey(from, to) });
  await notify(
    to,
    "friend.request",
    `${(await User.findById(from, "name")).name} sent you a friend request`,
    "/messages",
  );
  changed(from, to);
  res.status(201).json(fr);
}
// Only the right person can move a pending request; anyone else just gets "not found".
const move = (who, status) => async (req, res) => {
  const uid = res.locals.uid;
  const fr = await FriendRequest.findOneAndUpdate(
    { _id: req.params.id, [who]: uid, status: "pending" },
    { status },
    { returnDocument: "after" },
  );
  if (!fr) throw new HttpError(404, "Request not found");
  if (status === "accepted")
    await notify(
      fr.from,
      "friend.accepted",
      `${(await User.findById(uid, "name")).name} accepted your friend request`,
      "/messages",
    );
  changed(fr.from, fr.to);
  res.json(fr);
};
export const accept = move("to", "accepted"),
  decline = move("to", "declined"),
  cancel = move("from", "cancelled");
export async function remove(req, res) {
  const fr = await FriendRequest.findOneAndDelete({
    pair: pairKey(res.locals.uid, req.params.userId),
    status: "accepted",
  });
  if (!fr) throw new HttpError(404, "You are not friends");
  changed(fr.from, fr.to); // existing conversations are untouched
  res.status(204).end();
}
