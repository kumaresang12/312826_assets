export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface GuestRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  id_number?: string;
  nationality?: string;
  date_of_birth?: string;
  address?: string;
  vip_status?: boolean;
  preferences?: string;
}

export interface GuestResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  id_number?: string;
  nationality?: string;
  date_of_birth?: string;
  address?: string;
  vip_status: boolean;
  preferences?: string;
  status: 'active' | 'checked_out' | 'blacklisted';
  created_at: string;
  updated_at: string;
}

export interface ReservationRequest {
  guest_id: string;
  room_id: string;
  check_in_date: string;
  check_out_date: string;
  adults?: number;
  children?: number;
  special_requests?: string;
  rate?: number;
}

export interface ReservationResponse {
  id: string;
  reservation_number: string;
  guest_id: string;
  room_id: string;
  check_in_date: string;
  check_out_date: string;
  adults: number;
  children: number;
  special_requests?: string;
  rate?: number;
  status: 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
  actual_check_in?: string;
  actual_check_out?: string;
  staff_notes?: string;
  final_charges?: number;
  guest?: GuestResponse;
  room?: RoomResponse;
  created_at: string;
  updated_at: string;
}

export interface RoomRequest {
  room_number: string;
  room_type: 'single' | 'double' | 'suite' | 'deluxe';
  floor: number;
  capacity?: number;
  rate: number;
  amenities?: string[];
  description?: string;
}

export interface RoomResponse {
  id: string;
  room_number: string;
  room_type: 'single' | 'double' | 'suite' | 'deluxe';
  floor: number;
  capacity: number;
  rate: number;
  amenities?: string[];
  description?: string;
  status: 'available' | 'occupied' | 'maintenance' | 'cleaning';
  created_at: string;
  updated_at: string;
}

export interface GuestListParams {
  search?: string;
  status?: 'active' | 'checked_out' | 'blacklisted';
  page?: number;
  page_size?: number;
}

export interface GuestListResponse {
  guests: GuestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ReservationListParams {
  guest_id?: string;
  room_number?: string;
  status?: 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
  check_in_date?: string;
  page?: number;
  page_size?: number;
}

export interface ReservationListResponse {
  reservations: ReservationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface RoomListParams {
  status?: string[];
  room_type?: 'single' | 'double' | 'suite' | 'deluxe';
  floor?: number;
  page?: number;
  page_size?: number;
}

export interface RoomListResponse {
  rooms: RoomResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CheckInRequest {
  staff_id: string;
  notes?: string;
}

export interface CheckOutRequest {
  staff_id: string;
  final_charges?: number;
  notes?: string;
}

export const GUEST_STATUS_OPTIONS = ['active', 'checked_out', 'blacklisted'] as const;
export type GuestStatus = typeof GUEST_STATUS_OPTIONS[number];

export const RESERVATION_STATUS_OPTIONS = ['confirmed', 'checked_in', 'checked_out', 'cancelled'] as const;
export type ReservationStatus = typeof RESERVATION_STATUS_OPTIONS[number];

export const ROOM_STATUS_OPTIONS = ['available', 'occupied', 'maintenance', 'cleaning'] as const;
export type RoomStatus = typeof ROOM_STATUS_OPTIONS[number];

export const ROOM_TYPE_OPTIONS = ['single', 'double', 'suite', 'deluxe'] as const;
export type RoomType = typeof ROOM_TYPE_OPTIONS[number];