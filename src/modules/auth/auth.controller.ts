import type { RequestHandler } from "express";
import { authService } from "./auth.service";

const signUp: RequestHandler = async (req, res) => {
  const result = await authService.signUp(req.body);
  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: result,
  });
};
const login: RequestHandler = async (req, res) => {
  const result = await authService.login(req.body);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};

export const authController = {
  signUp,
  login,
};
