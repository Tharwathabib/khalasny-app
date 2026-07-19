import { api } from "./api";
import type { Booking, BookingStatus, CreateBookingPayload } from "./types";

export const bookingApi = {
  list: (token: string) =>
    api.get<Booking[]>("/api/bookings/", token),

  get: (id: number, token: string) =>
    api.get<Booking>(`/api/bookings/${id}/`, token),

  create: (payload: CreateBookingPayload, token: string) =>
    api.post<Booking>("/api/bookings/", payload, token),

  updateStatus: (
    id: number,
    body: { status: BookingStatus; quoted_price?: number },
    token: string,
  ) => api.patch<Booking>(`/api/bookings/${id}/status/`, body, token),

  submitReview: (
    bookingId: number,
    body: { rating: number; comment: string },
    token: string,
  ) =>
    api.post<{ id: number; rating: number; comment: string }>(
      `/api/bookings/${bookingId}/review/`,
      body,
      token,
    ),

  initiatePayment: (bookingId: number, token: string) =>
    api.post<{ checkout_token: string }>(
      `/api/bookings/${bookingId}/pay/`,
      {},
      token,
    ),
};
