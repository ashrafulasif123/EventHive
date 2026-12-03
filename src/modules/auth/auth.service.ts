import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import { jwtChecking } from "../../utils/jwtChecking";
import { passwordChecking } from "../../utils/passwordChecking";

import type { IUser } from "./auth.interface";

const signUp = async (payLoad: IUser) => {
  const { name, email, password, role } = payLoad;
  if (!name || !email || !password) {
    throw new AppError(400, "validation failure");
  }
  const hashPassword = await passwordChecking.hashingPassword(password);
  const isEmailExist = await pool.query(
    `
    SELECT * FROM users WHERE email = $1  
  `,
    [email],
  );

  if (isEmailExist.rowCount === 1) {
    throw new AppError(409, "email already registered");
  }
  const result = await pool.query(
    `
    INSERT INTO users(name, email, password, role)
    VALUES($1, $2, $3, COALESCE($4, 'attendee')) RETURNING id, name, email, role, created_at, updated_at  
  `,
    [name, email, hashPassword, role],
  );
  return result.rows[0];
};

const login = async (payLoad: { email: string; password: string }) => {
  const { email, password } = payLoad;

  if (!email || !password) {
    throw new AppError(400, "validation failure");
  }
  const user = await pool.query(
    `
    SELECT * FROM users WHERE email = $1  
  `,
    [email],
  );

  if (user.rows.length === 0) {
    throw new AppError(401, "invalid email or password");
  }
  const matchPassword = await passwordChecking.comparePassword(
    password,
    user.rows[0].password,
  );
  if (!matchPassword) {
    throw new AppError(401, "invalid email or password");
  }

  const userPayLoad = {
    id: user.rows[0].id,
    email: user.rows[0].email,
    role: user.rows[0].role,
  };

  const token = await jwtChecking.generateToken(userPayLoad);
  return {
    token,
    user: {
      id: user.rows[0].id,
      name: user.rows[0].name,
      email: user.rows[0].email,
      role: user.rows[0].role,
    },
  };
};

export const authService = {
  signUp,
  login,
};
