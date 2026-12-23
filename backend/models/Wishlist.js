import mongoose from "mongoose";
export default mongoose.model(
  "Wishlist",
  new mongoose.Schema(
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      listing: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Listing",
        required: true,
      },
    },
    { timestamps: true },
  ).index({ user: 1, listing: 1 }, { unique: true }),
);
