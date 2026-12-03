import type { RequestHandler } from "express";
import { eventService } from "./event.service";

const createEvent: RequestHandler = async (req, res) => {
  const result = await eventService.createEvent(req.body, req.user?.id);

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: result,
  });
};

const getAllEvents: RequestHandler = async (req, res) => {
  const result = await eventService.getAllEvents();

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: result,
  });
};

const getSingleEvent: RequestHandler = async (req, res) => {
  const { id } = req.params;
  const result = await eventService.getSingleEvent(id as string);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: result,
  });
};

const updateEvent: RequestHandler = async (req, res) => {
  const { id } = req.params;
  const result = await eventService.updateEvent(id as string, req.body);

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: result,
  });
};

const deleteEvent: RequestHandler = async (req, res) => {
  const { id } = req.params;
  const result = await eventService.deleteEvent(id as string, req.user?.id);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: result,
  });
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
