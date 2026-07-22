export interface RouteCreateRequest {
  name: string;
  route_type: 'fixed' | 'flexible' | 'express' | 'circular' | 'hybrid';
  origin: string;
  destination: string;
  description?: string;
  distance_km?: number;
  estimated_duration_minutes?: number;
  status?: 'active' | 'inactive' | 'maintenance';
}

export interface RouteUpdateRequest {
  name?: string;
  route_type?: 'fixed' | 'flexible' | 'express' | 'circular' | 'hybrid';
  origin?: string;
  destination?: string;
  description?: string;
  distance_km?: number;
  estimated_duration_minutes?: number;
  status?: 'active' | 'inactive' | 'maintenance';
}

export interface RouteResponse {
  id: string;
  name: string;
  route_type: 'fixed' | 'flexible' | 'express' | 'circular' | 'hybrid';
  origin: string;
  destination: string;
  description: string | null;
  distance_km: number | null;
  estimated_duration_minutes: number | null;
  status: 'active' | 'inactive' | 'maintenance';
  created_at: string;
  updated_at: string;
}

export interface RouteListParams {
  route_type?: 'fixed' | 'flexible' | 'express' | 'circular' | 'hybrid';
  status?: 'active' | 'inactive' | 'maintenance';
  page?: number;
  page_size?: number;
}

export interface RouteListResponse {
  data: RouteResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface VehicleCreateRequest {
  license_plate: string;
  vehicle_type: 'bus' | 'minibus' | 'shuttle_van' | 'accessible_shuttle';
  capacity: number;
  make: string;
  model: string;
  year: number;
  vin?: string;
  accessibility_features?: boolean;
  gps_enabled?: boolean;
  status?: 'active' | 'maintenance' | 'out_of_service';
}

export interface VehicleUpdateRequest {
  license_plate?: string;
  vehicle_type?: 'bus' | 'minibus' | 'shuttle_van' | 'accessible_shuttle';
  capacity?: number;
  make?: string;
  model?: string;
  year?: number;
  vin?: string;
  accessibility_features?: boolean;
  gps_enabled?: boolean;
  status?: 'active' | 'maintenance' | 'out_of_service';
}

export interface VehicleResponse {
  id: string;
  license_plate: string;
  vehicle_type: 'bus' | 'minibus' | 'shuttle_van' | 'accessible_shuttle';
  capacity: number;
  make: string;
  model: string;
  year: number;
  vin: string | null;
  accessibility_features: boolean;
  gps_enabled: boolean;
  status: 'active' | 'maintenance' | 'out_of_service';
  created_at: string;
  updated_at: string;
}

export interface VehicleListParams {
  vehicle_type?: 'bus' | 'minibus' | 'shuttle_van' | 'accessible_shuttle';
  status?: 'active' | 'maintenance' | 'out_of_service';
  page?: number;
  page_size?: number;
}

export interface VehicleListResponse {
  data: VehicleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DriverCreateRequest {
  first_name: string;
  last_name: string;
  license_number: string;
  license_class?: string;
  license_expiry?: string;
  phone: string;
  email: string;
  hire_date?: string;
  status?: 'active' | 'inactive' | 'on_leave';
}

export interface DriverUpdateRequest {
  first_name?: string;
  last_name?: string;
  license_number?: string;
  license_class?: string;
  license_expiry?: string;
  phone?: string;
  email?: string;
  hire_date?: string;
  status?: 'active' | 'inactive' | 'on_leave';
}

export interface DriverResponse {
  id: string;
  first_name: string;
  last_name: string;
  license_number: string;
  license_class: string | null;
  license_expiry: string | null;
  phone: string;
  email: string;
  hire_date: string | null;
  status: 'active' | 'inactive' | 'on_leave';
  created_at: string;
  updated_at: string;
}

export interface DriverListParams {
  status?: 'active' | 'inactive' | 'on_leave';
  available_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface DriverListResponse {
  data: DriverResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface BookingCreateRequest {
  route_id: string;
  trip_date: string;
  passenger_name: string;
  passenger_email: string;
  passenger_phone?: string;
  passenger_count: number;
  accessibility_required?: boolean;
  pickup_location?: string;
  dropoff_location?: string;
  special_requests?: string;
}

export interface BookingUpdateRequest {
  trip_date?: string;
  passenger_name?: string;
  passenger_email?: string;
  passenger_phone?: string;
  passenger_count?: number;
  accessibility_required?: boolean;
  pickup_location?: string;
  dropoff_location?: string;
  special_requests?: string;
  status?: 'confirmed' | 'cancelled' | 'completed' | 'no_show';
}

export interface BookingResponse {
  id: string;
  booking_number: string;
  route_id: string;
  route_name: string;
  trip_date: string;
  passenger_name: string;
  passenger_email: string;
  passenger_phone: string | null;
  passenger_count: number;
  accessibility_required: boolean;
  pickup_location: string | null;
  dropoff_location: string | null;
  special_requests: string | null;
  status: 'confirmed' | 'cancelled' | 'completed' | 'no_show';
  created_at: string;
  updated_at: string;
}

export interface BookingListParams {
  status?: 'confirmed' | 'cancelled' | 'completed' | 'no_show';
  passenger_email?: string;
  route_id?: string;
  page?: number;
  page_size?: number;
}

export interface BookingListResponse {
  data: BookingResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TripResponse {
  id: string;
  trip_number: string;
  route_id: string;
  route_name: string;
  vehicle_id: string;
  vehicle_license_plate: string;
  driver_id: string;
  driver_name: string;
  scheduled_departure: string;
  actual_departure: string | null;
  estimated_arrival: string;
  actual_arrival: string | null;
  current_latitude: number | null;
  current_longitude: number | null;
  passenger_count: number;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'delayed';
  created_at: string;
  updated_at: string;
}

export interface TripListParams {
  status?: 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'delayed';
  route_id?: string;
  vehicle_id?: string;
  driver_id?: string;
  date?: string;
  page?: number;
  page_size?: number;
}

export interface TripListResponse {
  data: TripResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export const ROUTE_TYPE_OPTIONS = ['fixed', 'flexible', 'express', 'circular', 'hybrid'] as const;
export type RouteType = typeof ROUTE_TYPE_OPTIONS[number];

export const ROUTE_STATUS_OPTIONS = ['active', 'inactive', 'maintenance'] as const;
export type RouteStatus = typeof ROUTE_STATUS_OPTIONS[number];

export const VEHICLE_TYPE_OPTIONS = ['bus', 'minibus', 'shuttle_van', 'accessible_shuttle'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];

export const VEHICLE_STATUS_OPTIONS = ['active', 'maintenance', 'out_of_service'] as const;
export type VehicleStatus = typeof VEHICLE_STATUS_OPTIONS[number];

export const DRIVER_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type DriverStatus = typeof DRIVER_STATUS_OPTIONS[number];

export const BOOKING_STATUS_OPTIONS = ['confirmed', 'cancelled', 'completed', 'no_show'] as const;
export type BookingStatus = typeof BOOKING_STATUS_OPTIONS[number];

export const TRIP_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled', 'delayed'] as const;
export type TripStatus = typeof TRIP_STATUS_OPTIONS[number];