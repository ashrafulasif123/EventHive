import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth.middleware";
import { USER_ROLE } from "./event.interface";

const eventRouter = Router();
eventRouter.post("/", auth(USER_ROLE.organizer), eventController.createEvent);
eventRouter.get("/", eventController.getAllEvents);
eventRouter.get("/:id", eventController.getSingleEvent);
eventRouter.put("/:id", auth(USER_ROLE.organizer), eventController.updateEvent);
eventRouter.delete(
  "/:id",
  auth(USER_ROLE.organizer),
  eventController.deleteEvent,
);

export default eventRouter;
