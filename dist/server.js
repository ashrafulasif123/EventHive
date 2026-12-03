
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/config/db.ts
import { Pool } from "pg";

// src/config/env.ts
import dotenv from "dotenv";
dotenv.config();
var config = {
  port: process.env.PORT,
  db: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET
};
var env_default = config;

// src/config/db.ts
var pool = new Pool({
  connectionString: env_default.db
});
var initDB = async () => {
  const createTable = `
    CREATE TABLE IF NOT EXISTS users(
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL
          CHECK (role IN ('attendee', 'organizer'))
          DEFAULT 'attendee',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()   
    );

    CREATE TABLE IF NOT EXISTS events(
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description VARCHAR(255) NOT NULL,
        category VARCHAR(255) NOT NULL,
        date TIMESTAMP NOT NULL,
        location VARCHAR(255) NOT NULL,
        total_seats INT NOT NULL,
        available_seats INT NOT NULL,
        price INT NOT NULL,
        organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
    
    CREATE TABLE IF NOT EXISTS bookings(
        id SERIAL PRIMARY KEY,
        event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        attendee_id INT NOT NULL REFERENCES users(id),
        tickets_booked INT NOT NULL,
        total_price INT NOT NULL,
        status VARCHAR(50) NOT NULL CHECK (status IN ('confirmed', 'cancelled')) DEFAULT 'confirmed',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
    );

  `;
  await pool.query(createTable);
  console.log("Database Successfully Created");
};

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
  }
};
var AppError_default = AppError;

// src/utils/jwtChecking.ts
import jwt from "jsonwebtoken";
var generateToken = async (payLoad) => {
  return jwt.sign(payLoad, env_default.jwt_secret, { expiresIn: "7d" });
};
var verifyToken = async (token) => {
  return jwt.verify(token, env_default.jwt_secret);
};
var jwtChecking = {
  generateToken,
  verifyToken
};

// src/utils/passwordChecking.ts
import bcrypt from "bcryptjs";
var passwordHash = async (plainPassword) => {
  return await bcrypt.hash(plainPassword, 10);
};
var passwordCompare = async (plainPassword, hashPassword) => {
  return await bcrypt.compare(plainPassword, hashPassword);
};
var passwordChecking = {
  hashingPassword: passwordHash,
  comparePassword: passwordCompare
};

// src/modules/auth/auth.service.ts
var signUp = async (payLoad) => {
  const { name, email, password, role } = payLoad;
  if (!name || !email || !password) {
    throw new AppError_default(400, "validation failure");
  }
  const hashPassword = await passwordChecking.hashingPassword(password);
  const isEmailExist = await pool.query(
    `
    SELECT * FROM users WHERE email = $1  
  `,
    [email]
  );
  if (isEmailExist.rowCount === 1) {
    throw new AppError_default(409, "email already registered");
  }
  const result = await pool.query(
    `
    INSERT INTO users(name, email, password, role)
    VALUES($1, $2, $3, COALESCE($4, 'attendee')) RETURNING id, name, email, role, created_at, updated_at  
  `,
    [name, email, hashPassword, role]
  );
  return result.rows[0];
};
var login = async (payLoad) => {
  const { email, password } = payLoad;
  if (!email || !password) {
    throw new AppError_default(400, "validation failure");
  }
  const user = await pool.query(
    `
    SELECT * FROM users WHERE email = $1  
  `,
    [email]
  );
  if (user.rows.length === 0) {
    throw new AppError_default(401, "invalid email or password");
  }
  const matchPassword = await passwordChecking.comparePassword(
    password,
    user.rows[0].password
  );
  if (!matchPassword) {
    throw new AppError_default(401, "invalid email or password");
  }
  const userPayLoad = {
    id: user.rows[0].id,
    email: user.rows[0].email,
    role: user.rows[0].role
  };
  const token = await jwtChecking.generateToken(userPayLoad);
  return {
    token,
    user: {
      id: user.rows[0].id,
      name: user.rows[0].name,
      email: user.rows[0].email,
      role: user.rows[0].role
    }
  };
};
var authService = {
  signUp,
  login
};

// src/modules/auth/auth.controller.ts
var signUp2 = async (req, res) => {
  const result = await authService.signUp(req.body);
  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: result
  });
};
var login2 = async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result
  });
};
var authController = {
  signUp: signUp2,
  login: login2
};

// src/modules/auth/auth.route.ts
var authRouter = Router();
authRouter.post("/signup", authController.signUp);
authRouter.post("/login", authController.login);
var auth_route_default = authRouter;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var createEvent = async (payLoad, roleId) => {
  const { title, description, category, date, location, total_seats, price } = payLoad;
  if (typeof title !== "string" || !title.trim() || typeof description !== "string" || !description.trim() || typeof category !== "string" || !category.trim() || !date || typeof location !== "string" || !location.trim() || typeof total_seats !== "number" || !Number.isInteger(total_seats) || total_seats <= 0 || typeof price !== "number" || price < 0) {
    throw new AppError_default(400, "Validation failure");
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
      roleId
    ]
  );
  return result.rows[0];
};
var getAllEvents = async () => {
  const result = await pool.query(
    `
     SELECT * FROM events
    `
  );
  return result.rows;
};
var getSingleEvent = async (eventId) => {
  const result = await pool.query(`SELECT * FROM events WHERE id = $1`, [
    eventId
  ]);
  if (result.rowCount === 0) {
    throw new AppError_default(404, "Event Not Found");
  }
  const organizerId = result.rows[0].organizer_id;
  const organizerInfo = await pool.query(`SELECT * FROM users WHERE id = $1`, [
    organizerId
  ]);
  if (organizerInfo.rowCount === 0) {
    throw new Error("No Organizer Found");
  }
  const organizer = {
    id: organizerId,
    name: organizerInfo.rows[0].name,
    email: organizerInfo.rows[0].email
  };
  result.rows[0].organizer = organizer;
  return result.rows[0];
};
var updateEvent = async (eventId, payLoad) => {
  const { title, description, category, date, location, total_seats, price } = payLoad;
  if (!payLoad || Object.keys(payLoad).length === 0) {
    throw new AppError_default(400, "empty body");
  }
  const event = await pool.query(
    `
    SELECT * FROM events WHERE id = $1  
  `,
    [eventId]
  );
  if (event.rowCount === 0) {
    throw new AppError_default(404, "Event Not found");
  }
  const bookingsTable = await pool.query(
    `
    SELECT * FROM bookings WHERE event_id = $1   
  `,
    [eventId]
  );
  if (total_seats) {
    if (total_seats < bookingsTable.rows[0].tickets_booked) {
      throw new AppError_default(400, "total_seats below tickets sold");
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
      eventId
    ]
  );
  if (result.rowCount === 0) {
    throw new Error("Not Updated");
  }
  return result.rows[0];
};
var deleteEvent = async (eventId, roleId) => {
  const event = await pool.query(
    `
    SELECT * FROM events WHERE id = $1  
  `,
    [eventId]
  );
  if (event.rowCount === 0) {
    throw new AppError_default(404, "Event Not found");
  }
  if (event.rows[0].organizer_id !== roleId) {
    throw new AppError_default(403, "Not the Owner");
  }
  const bookingTable = await pool.query(
    `
    SELECT * FROM bookings WHERE event_id = $1  
  `,
    [eventId]
  );
  const isEventCancel = bookingTable.rows[0].status;
  if (isEventCancel === "confirmed") {
    throw new AppError_default(400, "event has confirmed bookings");
  }
  const result = await pool.query(
    `DELETE FROM events WHERE id = $1 RETURNING *`,
    [eventId]
  );
  if (result.rowCount === 0) {
    throw new Error("No event Found");
  }
  return result.rows[0];
};
var eventService = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/modules/event/event.controller.ts
var createEvent2 = async (req, res) => {
  const result = await eventService.createEvent(req.body, req.user?.id);
  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: result
  });
};
var getAllEvents2 = async (req, res) => {
  const result = await eventService.getAllEvents();
  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: result
  });
};
var getSingleEvent2 = async (req, res) => {
  const { id } = req.params;
  const result = await eventService.getSingleEvent(id);
  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: result
  });
};
var updateEvent2 = async (req, res) => {
  const { id } = req.params;
  const result = await eventService.updateEvent(id, req.body);
  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: result
  });
};
var deleteEvent2 = async (req, res) => {
  const { id } = req.params;
  const result = await eventService.deleteEvent(id, req.user?.id);
  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: result
  });
};
var eventController = {
  createEvent: createEvent2,
  getAllEvents: getAllEvents2,
  getSingleEvent: getSingleEvent2,
  updateEvent: updateEvent2,
  deleteEvent: deleteEvent2
};

// src/middleware/auth.middleware.ts
var auth = (...roles) => {
  return async (req, res, next) => {
    const token = req.headers.authorization;
    if (!token) {
      res.status(401).json({
        success: false,
        message: "missing/invalid token"
      });
      return;
    }
    const decode = await jwtChecking.verifyToken(token);
    if (roles.length && !roles.includes(decode.role)) {
      res.status(403).json({
        success: false,
        message: "caller is not an organizer"
      });
      return;
    }
    req.user = decode;
    next();
  };
};
var auth_middleware_default = auth;

// src/modules/event/event.interface.ts
var USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer"
};

// src/modules/event/event.route.ts
var eventRouter = Router2();
eventRouter.post("/", auth_middleware_default(USER_ROLE.organizer), eventController.createEvent);
eventRouter.get("/", eventController.getAllEvents);
eventRouter.get("/:id", eventController.getSingleEvent);
eventRouter.put("/:id", auth_middleware_default(USER_ROLE.organizer), eventController.updateEvent);
eventRouter.delete(
  "/:id",
  auth_middleware_default(USER_ROLE.organizer),
  eventController.deleteEvent
);
var event_route_default = eventRouter;

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.service.ts
var createBooking = async (userId, payLoad) => {
  const { event_id, tickets_booked } = payLoad;
  const eventQuery = await pool.query(
    `
    SELECT * FROM events WHERE id = $1
  `,
    [event_id]
  );
  const event = eventQuery.rows[0];
  if (eventQuery.rowCount === 0) {
    throw new AppError_default(404, "Not Found");
  }
  if (event.available_seats < tickets_booked) {
    throw new AppError_default(404, "insufficient seats");
  }
  if (event.organizer_id === userId) {
    throw new AppError_default(403, "organizers cannot book their own events");
  }
  if (tickets_booked < 1) {
    throw new AppError_default(404, "Ticked booked number is invalid");
  }
  if (event.available_seats < tickets_booked) {
    throw new AppError_default(404, "Sold Out");
  }
  if (event.date <= /* @__PURE__ */ new Date()) {
    throw new AppError_default(400, "event date has already passed");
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
    [updateAvailableSeats, event_id]
  );
  const result = await pool.query(
    `
    INSERT INTO bookings(event_id, attendee_id, tickets_booked, total_price)
    VALUES($1, $2, $3, $4) RETURNING *
  `,
    [event_id, userId, tickets_booked, totalPrice]
  );
  return result.rows[0];
};
var getUserBookings = async (userId) => {
  const bookingsDB = await pool.query(
    `
    SELECT id, event_id, tickets_booked, total_price, status, created_at FROM bookings
    WHERE attendee_id = $1
    ORDER BY created_at DESC;   
  `,
    [userId]
  );
  if (bookingsDB.rowCount === 0) {
    throw new AppError_default(403, "Forbidden");
  }
  return bookingsDB.rows;
};
var cancelBooking = async (bookingId, userId, payLoad) => {
  const { status } = payLoad;
  const bookingsDB = await pool.query(
    `
    SELECT * FROM bookings
    WHERE id = $1
  `,
    [bookingId]
  );
  const booking = bookingsDB.rows[0];
  if (bookingsDB.rowCount === 0) {
    throw new AppError_default(404, "Not Found");
  }
  if (booking.attendee_id !== userId) {
    throw new AppError_default(403, "Forbidden");
  }
  if (booking.status === "cancelled") {
    throw new AppError_default(409, "Conflict");
  }
  const eventId = booking.event_id;
  const eventsDB = await pool.query(
    `
    SELECT * FROM events
    WHERE id = $1 
  `,
    [eventId]
  );
  const event = eventsDB.rows[0];
  if (event.length === 0) {
    throw new AppError_default(404, "Event Not Found");
  }
  if (event.date <= /* @__PURE__ */ new Date()) {
    throw new AppError_default(
      400,
      "Booking cannot be cancelled after the event has started"
    );
  }
  const bookingCancelled = await pool.query(
    `
      UPDATE bookings
      SET
      status = $1 
      
      WHERE id = $2 RETURNING *
  `,
    [status, bookingId]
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
    [updateAvailableSeats, eventId]
  );
  return bookingCancelled.rows[0];
};
var bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking
};

// src/modules/booking/booking.controller.ts
var createBooking2 = async (req, res) => {
  const id = req.user?.id;
  const result = await bookingService.createBooking(id, req.body);
  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: result
  });
};
var getUserBookings2 = async (req, res) => {
  const id = req.user?.id;
  const result = await bookingService.getUserBookings(id);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: result
  });
};
var cancelBooking2 = async (req, res) => {
  const id = req.user?.id;
  const result = await bookingService.cancelBooking(
    req.params.id,
    id,
    req.body
  );
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: result
  });
};
var bookingController = {
  createBooking: createBooking2,
  getUserBookings: getUserBookings2,
  cancelBooking: cancelBooking2
};

// src/modules/booking/booking.route.ts
var bookingRouter = Router3();
bookingRouter.post(
  "/",
  auth_middleware_default(USER_ROLE.attendee, USER_ROLE.organizer),
  bookingController.createBooking
);
bookingRouter.get(
  "/",
  auth_middleware_default(USER_ROLE.attendee, USER_ROLE.organizer),
  bookingController.getUserBookings
);
bookingRouter.patch(
  "/:id/cancel",
  auth_middleware_default(USER_ROLE.attendee, USER_ROLE.organizer),
  bookingController.cancelBooking
);
var booking_route_default = bookingRouter;

// src/middleware/error.middleware.ts
var globalErrorHandler = (err, req, res, next) => {
  const statusCode = err instanceof AppError_default ? err.statusCode : 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
};
var error_middleware_default = globalErrorHandler;

// src/app.ts
var app = express();
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded());
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "This is the root route"
  });
});
app.use("/api/v1/auth", auth_route_default);
app.use("/api/v1/events", event_route_default);
app.use("/api/v1/bookings", booking_route_default);
app.use(error_middleware_default);
var app_default = app;

// src/server.ts
var main = () => {
  initDB();
  app_default.listen(env_default.port, () => {
    console.log(`Server is successfully running on port ${env_default.port}`);
  });
};
main();
//# sourceMappingURL=server.js.map