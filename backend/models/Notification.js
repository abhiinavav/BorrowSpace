import mongoose from "mongoose";
export default mongoose.model(
  "Notification",
  new mongoose.Schema(
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      type: { type: String, required: true },
      text: { type: String, required: true, maxlength: 200 },
      link: { type: String, default: "/dashboard" },
      read: { type: Boolean, default: false },
    },
    { timestamps: true },
  ).index({ user: 1, createdAt: -1 }),
);
