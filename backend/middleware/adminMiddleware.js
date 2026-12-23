import { HttpError } from "../utils/apiResponse.js";
// Runs after protect, which loads the role from the database on every request.
export const requireAdmin = (_req, res, next) =>
  next(
    res.locals.role === "admin" ? undefined : new HttpError(403, "Admins only"),
  );
