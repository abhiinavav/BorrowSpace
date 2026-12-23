import mongoose from "mongoose";
export default mongoose.model(
  "AuditLog",
  new mongoose.Schema(
    {
      actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      action: { type: String, required: true },
      targetType: String,
      target: mongoose.Schema.Types.ObjectId,
      detail: String,
    },
    { timestamps: true },
  ).index({ createdAt: -1 }),
);
