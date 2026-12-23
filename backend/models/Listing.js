import mongoose from "mongoose";
const str = (max) => ({
  type: String,
  required: true,
  trim: true,
  maxlength: max,
});
export default mongoose.model(
  "Listing",
  new mongoose.Schema(
    {
      owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      title: str(100),
      description: str(2000),
      category: str(40),
      condition: {
        type: String,
        enum: ["New", "Like New", "Good", "Fair"],
        required: true,
      },
      location: str(120),
      maxDays: { type: Number, min: 1, max: 60, default: 7 },
      images: { type: [String], validate: (v) => v.length <= 5 },
      rev: { type: Number, default: 0 }, // bumped so competing transactions conflict
      status: {
        type: String,
        enum: ["Active", "Paused", "Archived", "Removed"],
        default: "Active",
      },
    },
    { timestamps: true },
  ).index({ status: 1, category: 1, createdAt: -1 }),
);
