import { matchedData } from "express-validator";
import User from "../models/User.js";
import Listing from "../models/Listing.js";
import BorrowRequest from "../models/BorrowRequest.js";
import Report from "../models/Report.js";
import Session from "../models/Session.js";
import AuditLog from "../models/AuditLog.js";
import { HttpError } from "../utils/apiResponse.js";
import { disconnectUser } from "../sockets/socketHandler.js";
import { notify } from "../services/notificationService.js";

const audit = (actor, action, targetType, target, detail = "") =>
  AuditLog.create({ actor, action, targetType, target, detail });
const rx = (s) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

export async function dashboard(_req, res) {
  const active = ["Approved", "Handed Over", "Return Requested"],
    open = { $in: ["Open", "Under Review"] };
  const [
    users,
    activeUsers,
    listings,
    activeTx,
    doneTx,
    pendingReports,
    openDisputes,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ status: "active" }),
    Listing.countDocuments({ status: "Active" }),
    BorrowRequest.countDocuments({ status: { $in: active } }),
    BorrowRequest.countDocuments({ status: "Returned" }),
    Report.countDocuments({ status: open }),
    Report.countDocuments({ status: open, targetType: "request" }),
  ]);
  res.json({
    users,
    activeUsers,
    listings,
    activeTransactions: activeTx,
    completedTransactions: doneTx,
    pendingReports,
    openDisputes,
  });
}
export async function listUsers(req, res) {
  const { search } = matchedData(req, { locations: ["query"] });
  res.json(
    await User.find(
      search ? { $or: [{ name: rx(search) }, { email: rx(search) }] } : {},
    )
      .sort({ createdAt: -1 })
      .limit(30),
  );
}
export async function setUserStatus(req, res) {
  const { status, reason = "" } = matchedData(req);
  if (req.params.id === res.locals.uid)
    throw new HttpError(400, "You can't change your own account status");
  const target = await User.findById(req.params.id);
  if (!target) throw new HttpError(404, "User not found");
  if (target.role === "admin")
    throw new HttpError(403, "Admin accounts can't be suspended here");
  target.status = status;
  await target.save();
  if (status === "suspended") {
    await Session.deleteMany({ user: target._id });
    disconnectUser(String(target._id));
  } // ends every device and live connection
  await audit(res.locals.uid, `user.${status}`, "user", target._id, reason);
  res.json(target);
}
export async function listListings(req, res) {
  const { status } = matchedData(req, { locations: ["query"] });
  res.json(
    await Listing.find(status ? { status } : {})
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("owner", "name"),
  );
}
export async function moderateListing(req, res) {
  const { action, reason = "" } = matchedData(req);
  const listing = await Listing.findByIdAndUpdate(
    req.params.id,
    {
      status: { remove: "Removed", pause: "Paused", restore: "Active" }[action],
    },
    { returnDocument: "after" },
  );
  if (!listing) throw new HttpError(404, "Listing not found");
  if (action === "remove")
    await BorrowRequest.updateMany(
      { listing: listing._id, status: "Pending" },
      { status: "Cancelled" },
    );
  await audit(
    res.locals.uid,
    `listing.${action}`,
    "listing",
    listing._id,
    reason,
  );
  res.json(listing);
}
export async function listReports(req, res) {
  const { status } = matchedData(req, { locations: ["query"] });
  res.json(
    await Report.find(status ? { status } : {})
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("reporter", "name"),
  );
}
export async function updateReport(req, res) {
  const { status, resolution } = matchedData(req);
  if (["Resolved", "Dismissed"].includes(status) && !resolution)
    throw new HttpError(400, "Add a resolution note");
  const r = await Report.findByIdAndUpdate(
    req.params.id,
    { status, resolution, resolvedBy: res.locals.uid },
    { returnDocument: "after" },
  );
  if (!r) throw new HttpError(404, "Report not found");
  await audit(res.locals.uid, `report.${status}`, "report", r._id, resolution);
  await notify(
    r.reporter,
    "report.updated",
    `Your report is now ${status.toLowerCase()}`,
  );
  res.json(r);
}
export const auditLog = async (_req, res) => {
  res.json(
    await AuditLog.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("actor", "name"),
  );
};
