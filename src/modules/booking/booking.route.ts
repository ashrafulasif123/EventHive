import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth.middleware";
import { USER_ROLE } from "../event/event.interface";
const bookingRouter = Router();
bookingRouter.post(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  bookingController.createBooking,
);
bookingRouter.get(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  bookingController.getUserBookings,
);
bookingRouter.patch(
  "/:id/cancel",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  bookingController.cancelBooking,
);

export default bookingRouter;
