export interface IUser {
  name: string;
  email: string;
  password: string;
  role: string;
}

export interface TPayload {
  id: number;
  email: string;
  role: "attendee" | "organizer";
}
