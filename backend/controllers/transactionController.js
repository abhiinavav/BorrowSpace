import { matchedData } from "express-validator";
import * as meetup from "../services/meetupService.js";
import * as conditions from "../services/conditionService.js";
import { transition } from "../services/bookingService.js";

const act = (action) => async (req, res) => {
  res.json(await transition(req.params.id, action, res.locals.uid));
};
export const handover = act("handover");
export const returnRequest = act("return-request");
export const confirmReturn = act("confirm-return");
export const getOne = async (req, res) => {
  res.json(await meetup.getTransaction(req.params.id, res.locals.uid));
};
export const proposeMeetup = async (req, res) => {
  res.json(
    await meetup.proposeMeetup(req.params.id, res.locals.uid, matchedData(req)),
  );
};
export const confirmMeetup = async (req, res) => {
  res.json(
    await meetup.confirmMeetup(
      req.params.id,
      res.locals.uid,
      matchedData(req).version,
    ),
  );
};
export const listConditions = async (req, res) => {
  res.json(await conditions.listConditions(req.params.id, res.locals.uid));
};
export const addCondition = async (req, res) => {
  res
    .status(201)
    .json(
      await conditions.addCondition(
        req.params.id,
        res.locals.uid,
        matchedData(req),
      ),
    );
};
