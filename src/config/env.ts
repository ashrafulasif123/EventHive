import dotenv from "dotenv";

dotenv.config();

const config = {
  port: process.env.PORT,
  db: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET as string,
};

export default config;
