export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface RoomCreateRequest {
  number: string;
  room_type: 'private' | 'shared' | 'dormitory';
  capacity: number;
  base_price: number;
  amenities?: ('wifi' | 'ac' | 'bathroom' | 'balcony' | 'tv' | 'fridge' | 'safe')[];
  description?: string;
}

export interface RoomUpdateRequest {
  number?: string;
  room_type?: 'private' | 'shared' | 'dormitory';
  capacity?: number;
  base_price?: number;
  amenities?: ('wifi' | 'ac' | 'bathroom' | 'balcony' | 'tv' | 'fridge' | 'safe')[];
  description?: string;
}

export interface RoomResponse {
  id: string;
  property_id: string;
  number: string;
  room_type: 'private' | 'shared' | 'dormitory';
  capacity: number;
  base_price: number;
  status: 'available' | 'occupied' | 'dirty' | 'maintenance' | 'blocked';
  amenities: ('wifi' | 'ac' | 'bathroom' | 'balcony' | 'tv' | 'fridge' | 'safe')[];
  description: string;
  created_at: string;
  updated_at: string;
}

export interface BookingCreateRequest {
  property_id: string;
  room_id: string;
  guest_name: string;
  guest_email: string;
  guest_phone?: string;
  check_in_date: string;
  check_out_date: string;
  total_guests: number;
  special_requests?: string;
}

export interface BookingUpdateRequest {
  room_id?: string;
  guest_name?: string;
  guest_email?: string;
  guest_phone?: string;
  check_in_date?: string;
  check_out_date?: string;
  total_guests?: number;
  special_requests?: string;
}

export interface BookingResponse {
  id: string;
  booking_number: string;
  property_id: string;
  room_id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  check_in_date: string;
  check_out_date: string;
  total_guests: number;
  status: 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled' | 'no_show';
  total_amount: number;
  paid_amount: number;
  balance_due: number;
  special_requests: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentCreateRequest {
  amount: number;
  payment_method: 'cash' | 'card' | 'bank_transfer' | 'e_wallet';
  reference?: string;
  notes?: string;
}

export interface PaymentResponse {
  id: string;
  booking_id: string;
  amount: number;
  payment_method: 'cash' | 'card' | 'bank_transfer' | 'e_wallet';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  reference: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface RoomListParams {
  status?: 'available' | 'occupied' | 'dirty' | 'maintenance' | 'blocked';
  room_type?: 'private' | 'shared' | 'dormitory';
  page?: number;
  page_size?: number;
}

export interface RoomListResponse {
  rooms: RoomResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface BookingListParams {
  property_id?: string;
  status?: 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled' | 'no_show';
  check_in_date?: string;
  check_out_date?: string;
  guest_name?: string;
  page?: number;
  page_size?: number;
}

export interface BookingListResponse {
  bookings: BookingResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const ROOM_STATUS_OPTIONS = ['available', 'occupied', 'dirty', 'maintenance', 'blocked'] as const;
export type RoomStatus = typeof ROOM_STATUS_OPTIONS[number];

export const ROOM_TYPE_OPTIONS = ['private', 'shared', 'dormitory'] as const;
export type RoomType = typeof ROOM_TYPE_OPTIONS[number];

export const BOOKING_STATUS_OPTIONS = ['confirmed', 'checked_in', 'checked_out', 'cancelled', 'no_show'] as const;
export type BookingStatus = typeof BOOKING_STATUS_OPTIONS[number];

export const AMENITY_OPTIONS = ['wifi', 'ac', 'bathroom', 'balcony', 'tv', 'fridge', 'safe'] as const;
export type Amenity = typeof AMENITY_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['cash', 'card', 'bank_transfer', 'e_wallet'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];