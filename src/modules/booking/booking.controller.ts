import type { RequestHandler } from "express";
import { bookingService } from "./booking.service";

const createBooking: RequestHandler = async (req, res) => {
  const id = req.user?.id;
  const result = await bookingService.createBooking(id, req.body);
  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: result,
  });
};

const getUserBookings: RequestHandler = async (req, res) => {
  const id = req.user?.id;
  const result = await bookingService.getUserBookings(id);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: result,
  });
};

const cancelBooking: RequestHandler = async (req, res) => {
  const id = req.user?.id;
  const result = await bookingService.cancelBooking(
    req.params.id as string,
    id,
    req.body,
  );
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: result,
  });
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
