import { api } from "./api";
import type {
  LoginPayload,
  SignupPayload,
  TokenPair,
  UserInfo,
  VerifyOTPPayload,
} from "./types";

export const authApi = {
  signup: (payload: SignupPayload) =>
    api.post<{ detail: string }>("/api/auth/signup/", payload),

  verifyOtp: (payload: VerifyOTPPayload) =>
    api.post<TokenPair>("/api/auth/verify-otp/", payload),

  login: (payload: LoginPayload) =>
    api.post<TokenPair>("/api/auth/login/", payload),

  refresh: (refreshToken: string) =>
    api.post<{ access: string }>("/api/auth/refresh/", {
      refresh: refreshToken,
    }),

  me: (token: string) =>
    api.get<UserInfo>("/api/auth/me/", token),
};
