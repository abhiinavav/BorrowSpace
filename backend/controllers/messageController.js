import mongoose from "mongoose";
import { matchedData } from "express-validator";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { HttpError } from "../utils/apiResponse.js";
import { emitTo } from "../sockets/socketHandler.js";
import { notify } from "../services/notificationService.js";

export async function conversations(_req, res) {
  const me = new mongoose.Types.ObjectId(res.locals.uid);
  res.json(
    await Message.aggregate([
      { $match: { $or: [{ sender: me }, { recipient: me }] } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: { $cond: [{ $eq: ["$sender", me] }, "$recipient", "$sender"] },
          last: { $first: "$$ROOT" },
          unread: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$recipient", me] },
                    { $eq: ["$read", false] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { "last.createdAt": -1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "peer",
        },
      },
      {
        $project: {
          unread: 1,
          last: { text: "$last.text", createdAt: "$last.createdAt" },
          peer: {
            $let: {
              vars: { p: { $first: "$peer" } },
              in: { _id: "$$p._id", name: "$$p.name" },
            },
          },
        },
      },
    ]),
  );
}
export async function history(req, res) {
  const me = res.locals.uid,
    peer = req.params.userId;
  const messages = await Message.find({
    $or: [
      { sender: me, recipient: peer },
      { sender: peer, recipient: me },
    ],
  })
    .sort({ createdAt: -1 })
    .limit(200);
  const { modifiedCount } = await Message.updateMany(
    { sender: peer, recipient: me, read: false },
    { read: true, readAt: new Date() },
  );
  if (modifiedCount) emitTo(peer, "read", { by: me }); // read receipt for the sender
  res.json(messages.reverse());
}
export async function send(req, res) {
  const to = req.params.userId,
    from = res.locals.uid;
  if (to === from) throw new HttpError(400, "You can't message yourself");
  if (!(await User.exists({ _id: to })))
    throw new HttpError(404, "User not found");
  const m = await Message.create({
    sender: from,
    recipient: to,
    text: matchedData(req).text,
  });
  emitTo(to, "message", m);
  await notify(to, "message.new", "You have a new message", "/messages");
  res.status(201).json(m);
}
