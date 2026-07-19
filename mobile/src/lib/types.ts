export type Role = "customer" | "tasker";

export type Trade =
  | "plumbing"
  | "electrical"
  | "carpentry"
  | "cleaning";

export interface Review {
  id: number;
  rating: number;
  comment: string;
  created_at: string;
}

export interface TaskerListItem {
  id: number;
  user_id: number;
  name: string;
  trade: Trade;
  area: string;
  price_min: number;
  price_max: number;
  verified: boolean;
  rating_average: number;
  rating_count: number;
  jobs_completed: number;
}

export interface TaskerDetail extends TaskerListItem {
  bio: string;
  latest_reviews: Review[];
}

export type BookingStatus =
  | "requested"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled";

export type PaymentMethod = "cash" | "online";
export type PaymentStatus = "not_required" | "pending" | "paid";

export interface Booking {
  id: number;
  customer_name: string;
  tasker_name: string;
  tasker_id: number;
  trade: Trade;
  description: string;
  address: string;
  status: BookingStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  quoted_price: number | null;
  created_at: string;
  updated_at: string;
}

export interface CreateBookingPayload {
  tasker: number;
  description: string;
  address: string;
  payment_method: PaymentMethod;
}

export interface UserInfo {
  id: number;
  phone: string;
  name: string;
  role: Role;
  is_dev: boolean;
}

export interface PendingTasker {
  id: number;
  user_id: number;
  name: string;
  phone: string;
  trade: Trade;
  bio: string;
  area: string;
  price_min: number;
  price_max: number;
  rejected: boolean;
  rejection_note: string;
}

export interface TokenPair {
  access: string;
  refresh: string;
}

export interface SignupPayload {
  phone: string;
  name: string;
  password: string;
  role: Role;
  tasker_profile?: {
    trade: string;
    bio?: string;
    area?: string;
    price_min: number;
    price_max: number;
  };
}

export interface VerifyOTPPayload {
  phone: string;
  code: string;
}

export interface LoginPayload {
  phone: string;
  password: string;
}
