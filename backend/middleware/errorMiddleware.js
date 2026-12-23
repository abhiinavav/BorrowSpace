import { HttpError } from "../utils/apiResponse.js";

export const notFound = (_req, _res, next) =>
  next(new HttpError(404, "Not found"));

export function errorHandler(e, _req, res, _next) {
  if (e.name === "MulterError")
    e = new HttpError(
      e.code === "LIMIT_FILE_SIZE" ? 413 : 400,
      e.code === "LIMIT_FILE_SIZE"
        ? "Images must be 5 MB or smaller"
        : "Invalid upload",
    );
  const status =
    e instanceof HttpError
      ? e.status
      : e.name === "CastError" || e.name === "ValidationError"
        ? 400
        : e.code === 11000
          ? 409
          : (e.status ?? 500);
  if (status === 500) console.error(e);
  res
    .status(status)
    .json({
      error:
        e.code === 11000
          ? "Already taken or already exists (email, username, request or booked dates)"
          : status === 500
            ? "Something went wrong"
            : e.message,
    });
}
