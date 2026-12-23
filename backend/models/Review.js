import mongoose from "mongoose";
const ref = (r) => ({
  type: mongoose.Schema.Types.ObjectId,
  ref: r,
  required: true,
});
export default mongoose.model(
  "Review",
  new mongoose.Schema(
    {
      request: ref("BorrowRequest"),
      author: ref("User"),
      subject: ref("User"),
      rating: { type: Number, required: true, min: 1, max: 5 },
      text: { type: String, required: true, trim: true, maxlength: 500 },
    },
    { timestamps: true },
  ).index({ request: 1, author: 1 }, { unique: true }),
);
