import ConditionRecord from "../models/ConditionRecord.js";
import { HttpError } from "../utils/apiResponse.js";
import { getTransaction } from "./meetupService.js";
import { notify } from "./notificationService.js";

// Which exchange statuses allow each kind of record.
const allowed = {
  handover: ["Approved", "Handed Over"],
  return: ["Handed Over", "Return Requested", "Returned"],
};

export async function listConditions(id, uid) {
  await getTransaction(id, uid); // participants and admins only
  return ConditionRecord.find({ request: id })
    .sort({ createdAt: 1 })
    .populate("author", "name");
}
export async function addCondition(id, uid, data) {
  const r = await getTransaction(id, uid);
  const me = [String(r.owner._id), String(r.borrower._id)].indexOf(uid);
  if (me < 0) throw new HttpError(404, "Exchange not found");
  if (!allowed[data.phase].includes(r.status))
    throw new HttpError(
      409,
      `A ${data.phase} record can't be added while the exchange is ${r.status}`,
    );
  const record = await ConditionRecord.create({
    ...data,
    request: id,
    author: uid,
  });
  await notify(
    me === 0 ? r.borrower._id : r.owner._id,
    "condition.added",
    `A ${data.phase} condition record was added for ${r.listing?.title ?? "your item"}`,
  );
  return record;
}
