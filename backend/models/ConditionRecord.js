import mongoose from "mongoose";
const ref = (r) => ({
  type: mongoose.Schema.Types.ObjectId,
  ref: r,
  required: true,
});
export default mongoose.model(
  "ConditionRecord",
  new mongoose.Schema(
    {
      request: ref("BorrowRequest"),
      author: ref("User"),
      phase: { type: String, enum: ["handover", "return"], required: true },
      description: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000,
      },
      damage: { type: String, trim: true, maxlength: 500, default: "" },
      photos: { type: [String], validate: (v) => v.length <= 5 },
    },
    { timestamps: true },
  ).index({ request: 1, phase: 1, author: 1 }, { unique: true }),
); // one record per person per phase
