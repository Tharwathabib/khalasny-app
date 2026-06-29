export type Role = "customer" | "tasker";

export type Trade =
  | "plumbing"
  | "electrical"
  | "carpentry"
  | "cleaning"
  | "ac"
  | "painting";

export interface Review {
  id: number;
  rating: number;
  comment: string;
  created_at: string;
}

export interface TaskerListItem {
  id: number;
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
