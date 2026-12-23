import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "crypto";

export const generateAccessToken = (userId) =>
  jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(userId),
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
  });
export const verifyAccessToken = (t) =>
  jwt.verify(t, process.env.JWT_SECRET, { algorithms: ["HS256"] });
export const newRefreshToken = () => randomBytes(48).toString("hex");
export const hashToken = (t) => createHash("sha256").update(t).digest("hex");
