import mongoose from "mongoose";
const ref = {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: true,
};
export default mongoose.model(
  "Message",
  new mongoose.Schema(
    {
      sender: ref,
      recipient: ref,
      text: { type: String, required: true, trim: true, maxlength: 1000 },
      read: { type: Boolean, default: false },
      readAt: Date,
    },
    { timestamps: true },
  )
    .index({ sender: 1, recipient: 1, createdAt: -1 })
    .index({ recipient: 1, read: 1 }),
);
