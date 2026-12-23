import mongoose from "mongoose";
const ref = (r) => ({
  type: mongoose.Schema.Types.ObjectId,
  ref: r,
  required: true,
});
export default mongoose.model(
  "BorrowRequest",
  new mongoose.Schema(
    {
      listing: ref("Listing"),
      owner: ref("User"),
      borrower: ref("User"),
      start: { type: String, required: true },
      end: { type: String, required: true },
      message: { type: String, maxlength: 500 },
      status: {
        type: String,
        default: "Pending",
        enum: [
          "Pending",
          "Approved",
          "Rejected",
          "Cancelled",
          "Handed Over",
          "Return Requested",
          "Returned",
        ],
      },
      // Participants-only. "version" changes whenever details change; confirmedBy holds who agreed to that version.
      meetup: {
        place: String,
        address: String,
        lat: Number,
        lng: Number,
        at: Date,
        proposedBy: mongoose.Schema.Types.ObjectId,
        version: Number,
        confirmedBy: [mongoose.Schema.Types.ObjectId],
      },
      history: [
        { status: String, by: mongoose.Schema.Types.ObjectId, at: Date },
      ],
    },
    { timestamps: true },
  )
    .index({ owner: 1, createdAt: -1 })
    .index({ borrower: 1, createdAt: -1 })
    .index(
      { listing: 1, borrower: 1, start: 1, end: 1 },
      { unique: true, partialFilterExpression: { status: "Pending" } },
    ),
);
