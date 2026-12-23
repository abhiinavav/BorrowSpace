import Notification from "../models/Notification.js";
import { HttpError } from "../utils/apiResponse.js";

export async function list(_req, res) {
  const user = res.locals.uid;
  const [items, unread] = await Promise.all([
    Notification.find({ user }).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ user, read: false }),
  ]);
  res.json({ items, unread });
}
export async function markRead(req, res) {
  const n = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: res.locals.uid },
    { read: true },
    { returnDocument: "after" },
  );
  if (!n) throw new HttpError(404, "Notification not found");
  res.json(n);
}
export async function markAllRead(_req, res) {
  await Notification.updateMany(
    { user: res.locals.uid, read: false },
    { read: true },
  );
  res.status(204).end();
}
