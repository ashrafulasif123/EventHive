## Project Overview

EventHive is an event management and booking REST API built with Node.js, Express.js, TypeScript, and PostgreSQL. It supports user authentication, role-based access control for attendees and organizers, event management, ticket booking, and booking cancellation.

# EventHive

## Project Overview

EventHive is an event management and booking REST API built with Node.js, Express.js, TypeScript, and PostgreSQL. It supports user authentication, role-based access control for attendees and organizers, event management, ticket booking, and booking cancellation.

## Features

- User registration and login
- JWT-based authentication
- Role-based access control (Attendee and Organizer)
- Event management
- Ticket booking
- Booking cancellation

## Technology Stack

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- JSON Web Token (JWT)
- bcryptjs

## Environment Variables

.env file in the root directory and configure the following variables:

PORT=5000
DATABASE_URL=postgresql://neondb_owner:npg_Kbiwo2edLgm6@ep-nameless-band-bdf0qcsa-pooler.c-8.us-east-2.aws.neon.tech/EventHive?sslmode=false&channel_binding=require
JWT_SECRET="@#$uet%^^$$ooLLU#$%^"

## Run the Project

Start the development server:

npm run dev

## API Documentation

### Base URL

http://localhost:5000

### Authentication Endpoints

http://localhost:5000/api/v1/auth

### Event Endpoints

http://localhost:5000/api/v1/events

### Booking Endpoints

http://localhost:5000/api/v1/bookings

## Error Handling

## Error Handling

The API uses centralized error handling with a custom `AppError` class. All errors are handled by a global error-handling middleware.

### Global Error Handler

```ts
import type { ErrorRequestHandler } from "express";
import AppError from "../utils/AppError";

const globalErrorHandler: ErrorRequestHandler = (err, req, res, next) => {
  const statusCode = err instanceof AppError ? err.statusCode : 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
};

export default globalErrorHandler;

### Middleware Registration

app.use(globalErrorHandler);

### Error Response Example

{
  "success": false,
  "message": "Event not found"
}

## Live Deployment

event-hive-alpha-plum.vercel.app


## GitHub Repository

https://github.com/ashrafulasif123/EventHive

## Interview Video

https://drive.google.com/file/d/1cRfqmfdLyEU31p2aS25Nmyt0R_NMfPm0/view?usp=sharing
```
