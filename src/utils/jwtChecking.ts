import jwt from "jsonwebtoken";
import config from "../config/env";
import type { TPayload } from "../modules/auth/auth.interface";

const generateToken = async (payLoad: TPayload) => {
  return jwt.sign(payLoad, config.jwt_secret, { expiresIn: "7d" });
};

const verifyToken = async (token: string) => {
  return jwt.verify(token, config.jwt_secret);
};

export const jwtChecking = {
  generateToken,
  verifyToken,
};
