export type Role = "customer" | "tasker";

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
