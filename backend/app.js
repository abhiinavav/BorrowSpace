import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { HttpError } from "./utils/apiResponse.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import authRoutes from "./routes/authRoutes.js";
import listingRoutes from "./routes/listingRoutes.js";
import borrowRoutes from "./routes/borrowRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import friendRoutes from "./routes/friendRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";

const app = express();
// Allowed frontend origins; never a wildcard, because cookies are sent.
const origins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((o) => new URL(o.trim()).origin);

app.set("trust proxy", 1);
app.use(
  helmet(),
  cors({ origin: origins, credentials: true }),
  express.json({ limit: "20kb" }),
  express.urlencoded({ extended: false, limit: "20kb" }),
  cookieParser(),
);
app.get("/health", (_req, res) => {
  res.json({ ok: true });
});
// CSRF guard: a custom header forces a CORS preflight, which only allowed origins pass.
app.use((req, _res, next) =>
  next(
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      req.get("x-requested-with") !== "borrowspace"
      ? new HttpError(403, "Forbidden")
      : undefined,
  ),
);
app.use("/api/auth", authRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/requests", borrowRoutes, transactionRoutes, reviewRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/users", userRoutes);
app.use("/api/friends", friendRoutes);
app.use(notFound, errorHandler);

export { origins };
export default app;
