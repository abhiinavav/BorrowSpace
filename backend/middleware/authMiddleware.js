import { HttpError } from "../utils/apiResponse.js";
import { verifyAccessToken } from "../utils/generateToken.js";
import User from "../models/User.js";

// Role and suspension are read from the database each time, so changes apply immediately.
export async function protect(req, res, next) {
  let uid;
  try {
    uid = verifyAccessToken(
      (req.headers.authorization ?? "").replace("Bearer ", ""),
    ).sub;
  } catch {
    return next(new HttpError(401, "Please sign in"));
  }
  const user = await User.findById(uid, "role status");
  if (!user) return next(new HttpError(401, "Please sign in"));
  if (user.status === "suspended")
    return next(new HttpError(403, "This account is suspended"));
  res.locals.uid = uid;
  res.locals.role = user.role;
  next();
}
