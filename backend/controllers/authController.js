import bcrypt from "bcrypt";
import { matchedData } from "express-validator";
import User from "../models/User.js";
import Session from "../models/Session.js";
import { HttpError } from "../utils/apiResponse.js";
import {
  generateAccessToken,
  newRefreshToken,
  hashToken,
} from "../utils/generateToken.js";

const cookieOptions = () => {
  const prod = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: prod,
    sameSite: prod ? "none" : "lax",
    path: "/api/auth",
  };
};
const dummyHash = bcrypt.hashSync("timing-equaliser", 12);

function send(res, user, token, remember, expiresAt) {
  res.cookie("refresh", token, {
    ...cookieOptions(),
    ...(remember && { maxAge: expiresAt.getTime() - Date.now() }),
  });
  return { accessToken: generateAccessToken(user) };
}
async function startSession(res, user, remember) {
  const token = newRefreshToken();
  const expiresAt = new Date(Date.now() + (remember ? 30 : 1) * 864e5);
  await Session.create({ user, remember, expiresAt, hash: hashToken(token) });
  return send(res, user, token, remember, expiresAt);
}

export async function register(req, res) {
  const { password, remember = false, acceptTerms, ...data } = matchedData(req);
  const user = await User.create({
    ...data,
    passwordHash: await bcrypt.hash(password, 12),
  });
  res.status(201).json(await startSession(res, user.id, remember));
}
export async function login(req, res) {
  const { email, password, remember = false } = matchedData(req);
  const user = await User.findOne({ email }).select("+passwordHash");
  const ok = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  if (!user || !ok) throw new HttpError(401, "Wrong email or password");
  if (user.status === "suspended")
    throw new HttpError(403, "This account is suspended");
  res.json(await startSession(res, user.id, remember));
}
export async function refresh(req, res) {
  const old = hashToken(String(req.cookies.refresh ?? ""));
  const token = newRefreshToken();
  const s = await Session.findOneAndUpdate(
    { hash: old, expiresAt: { $gt: new Date() } },
    { hash: hashToken(token), $push: { oldHashes: old } },
    { returnDocument: "after" },
  );
  if (!s) {
    await Session.deleteOne({ oldHashes: old }); // a reused token ends that session
    throw new HttpError(401, "Session expired");
  }
  if ((await User.findById(s.user, "status"))?.status !== "active") {
    await Session.deleteOne({ _id: s._id });
    throw new HttpError(403, "This account is suspended");
  }
  res.json(send(res, String(s.user), token, !!s.remember, s.expiresAt));
}
export async function logout(req, res) {
  const h = hashToken(String(req.cookies.refresh ?? ""));
  await Session.deleteOne({ $or: [{ hash: h }, { oldHashes: h }] });
  res.clearCookie("refresh", cookieOptions()).status(204).end();
}
export const me = async (_req, res) => {
  res.json(await User.findById(res.locals.uid));
};
