import type { NextFunction, Request, Response } from "express";
import type { Role } from "../modules/event/event.interface";
import { jwtChecking } from "../utils/jwtChecking";
import type { JwtPayload } from "jsonwebtoken";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization;
    if (!token) {
      res.status(401).json({
        success: false,
        message: "missing/invalid token",
      });
      return;
    }
    const decode = (await jwtChecking.verifyToken(token)) as JwtPayload;

    if (roles.length && !roles.includes(decode.role)) {
      res.status(403).json({
        success: false,
        message: "caller is not an organizer",
      });
      return;
    }
    req.user = decode;
    next();
  };
};

export default auth;
