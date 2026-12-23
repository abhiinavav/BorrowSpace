import mongoose from "mongoose";
const str = (max) => ({
  type: String,
  required: true,
  trim: true,
  maxlength: max,
});
export default mongoose.model(
  "User",
  new mongoose.Schema(
    {
      name: str(80),
      email: { ...str(160), lowercase: true, unique: true },
      passwordHash: { type: String, required: true, select: false },
      location: str(120),
      username: {
        type: String,
        trim: true,
        lowercase: true,
        unique: true,
        sparse: true,
      },
      bio: { type: String, trim: true, maxlength: 200 },
      status: {
        type: String,
        enum: ["active", "suspended"],
        default: "active",
      },
      role: { type: String, enum: ["user", "admin"], default: "user" },
    },
    { timestamps: true },
  ),
);
