export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  HealthResponse,
  ConversionRequest,
  ConversionResponse,
  ConversionListParams,
  ConversionListResponse,
  FavoriteRequest,
  FavoriteResponse,
  FavoriteListResponse,
  MeetingRequest,
  MeetingResponse,
  MeetingListParams,
  MeetingListResponse,
  CalendarRequest,
  CalendarResponse,
  CalendarListResponse,
  TimezoneListParams,
  TimezoneListResponse
} from './types';

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_conversions(params: ConversionListParams = {}): Promise<ConversionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/conversions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_conversion(data: ConversionRequest): Promise<ConversionResponse> {
  const res = await fetch(`${BASE}/api/v1/conversions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_favorites(): Promise<FavoriteListResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_favorite(data: FavoriteRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_favorite(id: string, data: FavoriteRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_favorite(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorites/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_meetings(params: MeetingListParams = {}): Promise<MeetingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/meetings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_meeting(id: string): Promise<MeetingResponse> {
  const res = await fetch(`${BASE}/api/v1/meetings/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_meeting(data: MeetingRequest): Promise<MeetingResponse> {
  const res = await fetch(`${BASE}/api/v1/meetings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_meeting(id: string, data: MeetingRequest): Promise<MeetingResponse> {
  const res = await fetch(`${BASE}/api/v1/meetings/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_meeting(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/meetings/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_calendars(): Promise<CalendarListResponse> {
  const res = await fetch(`${BASE}/api/v1/calendars`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_calendar(data: CalendarRequest): Promise<CalendarResponse> {
  const res = await fetch(`${BASE}/api/v1/calendars`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_calendar(id: string, data: CalendarRequest): Promise<CalendarResponse> {
  const res = await fetch(`${BASE}/api/v1/calendars/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_calendar(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/calendars/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_timezones(params: TimezoneListParams = {}): Promise<TimezoneListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/timezones?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}