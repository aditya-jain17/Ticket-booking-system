// Authentication types

export interface User {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
}

export interface AuthResponse {
  user: User;
  token: string;
}

// Event types

export type Category = "CONCERT" | "CONFERENCE" | "SPORTS" | "THEATRE";

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export interface EventsPage {
  data: EventItem[];
  page: number;
  pageSize: number;
  total: number;
}

// Booking types

export type BookingStatus = "CONFIRMED" | "CANCELLED";

export interface BookingItem {
  id: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
  cancellable: boolean;
  event: {
    id: string;
    code: string;
    name: string;
    venue: string;
    startsAt: string;
  };
}