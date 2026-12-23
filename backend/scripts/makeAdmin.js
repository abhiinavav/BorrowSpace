// Usage: npm run make-admin -- someone@example.com   (there is no public admin sign-up)
import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";

await mongoose.connect(process.env.MONGO_URI);
const r = await User.updateOne(
  { email: String(process.argv[2]).toLowerCase() },
  { role: "admin" },
);
console.log(
  r.matchedCount
    ? "Done. That account is now an admin."
    : "No user with that email.",
);
await mongoose.disconnect();
