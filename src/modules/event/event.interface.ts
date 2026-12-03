export interface IEvent {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  available_seats: number;
  price: number;
}

export type Role = "attendee" | "organizer";
export const USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer",
} as const;
