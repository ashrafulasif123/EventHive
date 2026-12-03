import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import type { IEvent } from "./event.interface";

const createEvent = async (payLoad: IEvent, roleId: number) => {
  const { title, description, category, date, location, total_seats, price } =
    payLoad;
  if (
    typeof title !== "string" ||
    !title.trim() ||
    typeof description !== "string" ||
    !description.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    !date ||
    typeof location !== "string" ||
    !location.trim() ||
    typeof total_seats !== "number" ||
    !Number.isInteger(total_seats) ||
    total_seats <= 0 ||
    typeof price !== "number" ||
    price < 0
  ) {
    throw new AppError(400, "Validation failure");
  }
  const result = await pool.query(
    `
        INSERT INTO events(title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      total_seats,
      price,
      roleId,
    ],
  );
  return result.rows[0];
};
const getAllEvents = async () => {
  const result = await pool.query(
    `
     SELECT * FROM events
    `,
  );
  return result.rows;
};

const getSingleEvent = async (eventId: string) => {
  const result = await pool.query(`SELECT * FROM events WHERE id = $1`, [
    eventId,
  ]);
  if (result.rowCount === 0) {
    throw new AppError(404, "Event Not Found");
  }

  const organizerId = result.rows[0].organizer_id;

  const organizerInfo = await pool.query(`SELECT * FROM users WHERE id = $1`, [
    organizerId,
  ]);

  if (organizerInfo.rowCount === 0) {
    throw new Error("No Organizer Found");
  }
  const organizer: { id: number; name: string; email: string } = {
    id: organizerId,
    name: organizerInfo.rows[0].name,
    email: organizerInfo.rows[0].email,
  };
  result.rows[0].organizer = organizer;

  return result.rows[0];
};

const updateEvent = async (eventId: string, payLoad: Partial<IEvent>) => {
  const { title, description, category, date, location, total_seats, price } =
    payLoad;
  if (!payLoad || Object.keys(payLoad).length === 0) {
    throw new AppError(400, "empty body");
  }
  const event = await pool.query(
    `
    SELECT * FROM events WHERE id = $1  
  `,
    [eventId],
  );
  if (event.rowCount === 0) {
    throw new AppError(404, "Event Not found");
  }
  const bookingsTable = await pool.query(
    `
    SELECT * FROM bookings WHERE event_id = $1   
  `,
    [eventId],
  );

  if (total_seats) {
    if (total_seats < bookingsTable.rows[0].tickets_booked) {
      throw new AppError(400, "total_seats below tickets sold");
    }
  }

  const result = await pool.query(
    `
     UPDATE events
     SET
     title = COALESCE($1, title), 
     description = COALESCE($2, description), 
     category = COALESCE($3, category), 
     date = COALESCE($4, date), 
     location = COALESCE($5, location), 
     total_seats = COALESCE($6, total_seats),
     available_seats = COALESCE($7, available_seats), 
     price = COALESCE($8, price),
     updated_at = NOW() 
     
     WHERE id = $9 RETURNING *
  `,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      total_seats ?? null,
      price ?? null,
      eventId,
    ],
  );
  if (result.rowCount === 0) {
    throw new Error("Not Updated");
  }

  return result.rows[0];
};

const deleteEvent = async (eventId: string, roleId: number) => {
  const event = await pool.query(
    `
    SELECT * FROM events WHERE id = $1  
  `,
    [eventId],
  );
  if (event.rowCount === 0) {
    throw new AppError(404, "Event Not found");
  }
  if (event.rows[0].organizer_id !== roleId) {
    throw new AppError(403, "Not the Owner");
  }
  const bookingTable = await pool.query(
    `
    SELECT * FROM bookings WHERE event_id = $1  
  `,
    [eventId],
  );
  const isEventCancel = bookingTable.rows[0].status;
  if (isEventCancel === "confirmed") {
    throw new AppError(400, "event has confirmed bookings");
  }
  const result = await pool.query(
    `DELETE FROM events WHERE id = $1 RETURNING *`,
    [eventId],
  );

  if (result.rowCount === 0) {
    throw new Error("No event Found");
  }

  return result.rows[0];
};

export const eventService = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
