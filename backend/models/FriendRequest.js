import mongoose from "mongoose";
const ref = {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: true,
};
// One document per request. "accepted" means the two are friends; removing a friend deletes it.
// The partial unique index allows only one pending-or-accepted relationship per pair, in either direction.
export default mongoose.model(
  "FriendRequest",
  new mongoose.Schema(
    {
      from: ref,
      to: ref,
      pair: { type: String, required: true },
      status: {
        type: String,
        enum: ["pending", "accepted", "declined", "cancelled"],
        default: "pending",
      },
    },
    { timestamps: true },
  )
    .index(
      { pair: 1 },
      {
        unique: true,
        partialFilterExpression: { status: { $in: ["pending", "accepted"] } },
      },
    )
    .index({ to: 1, status: 1 })
    .index({ from: 1, status: 1 }),
);
