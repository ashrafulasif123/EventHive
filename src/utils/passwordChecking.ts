import bcrypt from "bcryptjs";

const passwordHash = async (plainPassword: string) => {
  return await bcrypt.hash(plainPassword, 10);
};

const passwordCompare = async (plainPassword: string, hashPassword: string) => {
  return await bcrypt.compare(plainPassword, hashPassword);
};

export const passwordChecking = {
  hashingPassword: passwordHash,
  comparePassword: passwordCompare,
};
