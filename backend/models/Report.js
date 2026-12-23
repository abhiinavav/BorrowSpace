import mongoose from "mongoose";
export const categories = [
  "Suspicious listing",
  "Inappropriate content",
  "Misleading description",
  "Damaged item",
  "Missing item",
  "Abusive behaviour",
  "Other",
];
export default mongoose.model(
  "Report",
  new mongoose.Schema(
    {
      reporter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      targetType: {
        type: String,
        enum: ["listing", "user", "request"],
        required: true,
      },
      target: { type: mongoose.Schema.Types.ObjectId, required: true },
      category: { type: String, enum: categories, required: true },
      description: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000,
      },
      status: {
        type: String,
        enum: ["Open", "Under Review", "Resolved", "Dismissed"],
        default: "Open",
      },
      resolution: { type: String, maxlength: 500 },
      resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
    { timestamps: true },
  )
    .index({ status: 1, createdAt: -1 })
    .index(
      { reporter: 1, target: 1 },
      {
        unique: true,
        partialFilterExpression: { status: { $in: ["Open", "Under Review"] } },
      },
    ),
);
