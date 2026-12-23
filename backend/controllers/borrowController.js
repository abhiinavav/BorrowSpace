import { matchedData } from "express-validator";
import BorrowRequest from "../models/BorrowRequest.js";
import Review from "../models/Review.js";
import { createRequest, transition } from "../services/bookingService.js";

export const create = async (req, res) => {
  res.status(201).json(await createRequest(res.locals.uid, matchedData(req)));
};

const list = (field) => async (_req, res) => {
  const found = await BorrowRequest.find({ [field]: res.locals.uid })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("listing", "title")
    .populate("borrower owner", "name");
  const done = (
    await Review.find({
      author: res.locals.uid,
      request: { $in: found.map((x) => x._id) },
    }).distinct("request")
  ).map(String);
  res.json(
    found.map((x) => ({
      ...x.toObject(),
      reviewed: done.includes(String(x._id)),
    })),
  );
};
export const sent = list("borrower");
export const received = list("owner");

const act = (action) => async (req, res) => {
  res.json(await transition(req.params.id, action, res.locals.uid));
};
export const approve = act("approve");
export const reject = act("reject");
export const cancel = act("cancel");
