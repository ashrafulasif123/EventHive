import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import type { IBooking } from "./booking.interface";

const createBooking = async (userId: number, payLoad: IBooking) => {
  const { event_id, tickets_booked } = payLoad;

  const eventQuery = await pool.query(
    `
    SELECT * FROM events WHERE id = $1
  `,
    [event_id],
  );
  const event = eventQuery.rows[0];

  if (eventQuery.rowCount === 0) {
    throw new AppError(404, "Not Found");
  }
  if (event.available_seats < tickets_booked) {
    throw new AppError(404, "insufficient seats");
  }
  if (event.organizer_id === userId) {
    throw new AppError(403, "organizers cannot book their own events");
  }
  if (tickets_booked < 1) {
    throw new AppError(404, "Ticked booked number is invalid");
  }
  if (event.available_seats < tickets_booked) {
    throw new AppError(404, "Sold Out");
  }
  if (event.date <= new Date()) {
    throw new AppError(400, "event date has already passed");
  }
  const availableSeats = event.available_seats;
  const updateAvailableSeats = availableSeats - tickets_booked;

  const totalPrice = event.price * tickets_booked;

  await pool.query(
    `
    UPDATE events
    SET
    available_seats = $1
    WHERE id = $2
  `,
    [updateAvailableSeats, event_id],
  );

  const result = await pool.query(
    `
    INSERT INTO bookings(event_id, attendee_id, tickets_booked, total_price)
    VALUES($1, $2, $3, $4) RETURNING *
  `,
    [event_id, userId, tickets_booked, totalPrice],
  );
  return result.rows[0];
};

const getUserBookings = async (userId: number) => {
  const bookingsDB = await pool.query(
    `
    SELECT id, event_id, tickets_booked, total_price, status, created_at FROM bookings
    WHERE attendee_id = $1
    ORDER BY created_at DESC;   
  `,
    [userId],
  );
  if (bookingsDB.rowCount === 0) {
    throw new AppError(403, "Forbidden");
  }

  // const eventsDB = await pool.query(
  //   `
  //   SELECT id, title, date, location FROM events
  //   WHERE id = $1
  // `,
  //   [eventId],
  // );
  // console.log(eventsDB.rows[0]);

  return bookingsDB.rows;
};

const cancelBooking = async (
  bookingId: string,
  userId: number,
  payLoad: { status: string },
) => {
  const { status } = payLoad;
  const bookingsDB = await pool.query(
    `
    SELECT * FROM bookings
    WHERE id = $1
  `,
    [bookingId],
  );
  const booking = bookingsDB.rows[0];

  if (bookingsDB.rowCount === 0) {
    throw new AppError(404, "Not Found");
  }
  if (booking.attendee_id !== userId) {
    throw new AppError(403, "Forbidden");
  }
  if (booking.status === "cancelled") {
    throw new AppError(409, "Conflict");
  }
  const eventId = booking.event_id;
  const eventsDB = await pool.query(
    `
    SELECT * FROM events
    WHERE id = $1 
  `,
    [eventId],
  );
  const event = eventsDB.rows[0];
  if (event.length === 0) {
    throw new AppError(404, "Event Not Found");
  }

  if (event.date <= new Date()) {
    throw new AppError(
      400,
      "Booking cannot be cancelled after the event has started",
    );
  }

  const bookingCancelled = await pool.query(
    `
      UPDATE bookings
      SET
      status = $1 
      
      WHERE id = $2 RETURNING *
  `,
    [status, bookingId],
  );
  const ticketBooked = booking.tickets_booked;
  const updateAvailableSeats = event.available_seats + ticketBooked;
  await pool.query(
    `
      UPDATE events
      SET
      available_seats = $1
      
      WHERE id = $2 
  `,
    [updateAvailableSeats, eventId],
  );

  return bookingCancelled.rows[0];
};

export const bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
