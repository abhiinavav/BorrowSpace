import mongoose from "mongoose";
// One document per booked day. The unique index makes double booking impossible.
export default mongoose.model(
  "Reservation",
  new mongoose.Schema({
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
    },
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BorrowRequest",
      required: true,
    },
    day: { type: String, required: true },
  }).index({ listing: 1, day: 1 }, { unique: true }),
);
