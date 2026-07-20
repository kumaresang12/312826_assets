import type { RoomCreateRequest, RoomUpdateRequest, RoomResponse, RoomListParams, RoomListResponse, BookingCreateRequest, BookingUpdateRequest, BookingResponse, BookingListParams, BookingListResponse, PaymentCreateRequest, PaymentResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_property_rooms(property_id: string, params: RoomListParams = {}): Promise<RoomListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/properties/${property_id}/rooms?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_room(property_id: string, data: RoomCreateRequest): Promise<RoomResponse> {
  const res = await fetch(`${BASE}/api/v1/properties/${property_id}/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_room(room_id: string): Promise<RoomResponse> {
  const res = await fetch(`${BASE}/api/v1/rooms/${room_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_room(room_id: string, data: RoomUpdateRequest): Promise<RoomResponse> {
  const res = await fetch(`${BASE}/api/v1/rooms/${room_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_room_status(room_id: string, status: string, notes?: string): Promise<RoomResponse> {
  const res = await fetch(`${BASE}/api/v1/rooms/${room_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, notes }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_bookings(params: BookingListParams = {}): Promise<BookingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/bookings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_booking(data: BookingCreateRequest): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_booking(booking_id: string): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${booking_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_booking(booking_id: string, data: BookingUpdateRequest): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${booking_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function check_in_guest(booking_id: string, notes?: string): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${booking_id}/check-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function check_out_guest(booking_id: string, notes?: string): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${booking_id}/check-out`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cancel_booking(booking_id: string, reason: string): Promise<BookingResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${booking_id}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_booking_payments(booking_id: string): Promise<PaymentResponse[]> {
  const res = await fetch(`${BASE}/api/v1/bookings/${booking_id}/payments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_payment(booking_id: string, data: PaymentCreateRequest): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/bookings/${booking_id}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function refund_payment(payment_id: string, amount: number, reason: string): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}/refund`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount, reason }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}