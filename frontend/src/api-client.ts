import type { 
  GuestRequest, 
  GuestResponse, 
  GuestListParams, 
  GuestListResponse,
  ReservationRequest,
  ReservationResponse,
  ReservationListParams,
  ReservationListResponse,
  RoomRequest,
  RoomResponse,
  RoomListParams,
  RoomListResponse,
  CheckInRequest,
  CheckOutRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_guests(params: GuestListParams = {}): Promise<GuestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/guests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_guest(guest: GuestRequest): Promise<GuestResponse> {
  const res = await fetch(`${BASE}/api/v1/guests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(guest)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_guest(id: string): Promise<GuestResponse> {
  const res = await fetch(`${BASE}/api/v1/guests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_guest(id: string, guest: GuestRequest): Promise<GuestResponse> {
  const res = await fetch(`${BASE}/api/v1/guests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(guest)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_guest(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/guests/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_reservations(params: ReservationListParams = {}): Promise<ReservationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reservations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_reservation(reservation: ReservationRequest): Promise<ReservationResponse> {
  const res = await fetch(`${BASE}/api/v1/reservations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reservation)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_reservation(id: string): Promise<ReservationResponse> {
  const res = await fetch(`${BASE}/api/v1/reservations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_reservation(id: string, reservation: ReservationRequest): Promise<ReservationResponse> {
  const res = await fetch(`${BASE}/api/v1/reservations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reservation)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_reservation(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/reservations/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function check_in_reservation(id: string, request: CheckInRequest): Promise<ReservationResponse> {
  const res = await fetch(`${BASE}/api/v1/reservations/${id}/check-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function check_out_reservation(id: string, request: CheckOutRequest): Promise<ReservationResponse> {
  const res = await fetch(`${BASE}/api/v1/reservations/${id}/check-out`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_rooms(params: RoomListParams = {}): Promise<RoomListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/rooms?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_room(room: RoomRequest): Promise<RoomResponse> {
  const res = await fetch(`${BASE}/api/v1/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(room)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_room(id: string): Promise<RoomResponse> {
  const res = await fetch(`${BASE}/api/v1/rooms/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_room(id: string, room: RoomRequest): Promise<RoomResponse> {
  const res = await fetch(`${BASE}/api/v1/rooms/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(room)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}