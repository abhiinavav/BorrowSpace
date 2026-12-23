import mongoose from "mongoose";
// One document per signed-in device; rotating a refresh token swaps the hash atomically.
export default mongoose.model(
  "Session",
  new mongoose.Schema(
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      hash: { type: String, unique: true },
      oldHashes: { type: [String], index: true },
      remember: Boolean,
      expiresAt: { type: Date, expires: 0 },
    },
    { timestamps: true },
  ),
);
