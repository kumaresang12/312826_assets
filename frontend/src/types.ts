export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface BookingRequest {
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  pickup_address: string;
  dropoff_address: string;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_lat: number;
  dropoff_lng: number;
  scheduled_at?: string;
  vehicle_type: VehicleType;
  notes?: string;
}

export interface BookingResponse {
  id: string;
  booking_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  pickup_address: string;
  dropoff_address: string;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_lat: number;
  dropoff_lng: number;
  scheduled_at: string;
  vehicle_type: VehicleType;
  status: BookingStatus;
  estimated_fare: number;
  actual_fare: number;
  distance_km: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface BookingListParams {
  status?: BookingStatus;
  customer_id?: string;
  driver_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface BookingListResponse {
  data: BookingResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DriverRequest {
  name: string;
  phone: string;
  email?: string;
  license_number: string;
  vehicle_id: string;
  status: DriverStatus;
  current_lat?: number;
  current_lng?: number;
}

export interface DriverResponse {
  id: string;
  driver_number: string;
  name: string;
  phone: string;
  email: string;
  license_number: string;
  vehicle_id: string;
  status: DriverStatus;
  current_lat: number;
  current_lng: number;
  rating: number;
  total_trips: number;
  created_at: string;
  updated_at: string;
}

export interface DriverListParams {
  status?: DriverStatus;
  location_lat?: number;
  location_lng?: number;
  radius_km?: number;
  page?: number;
  page_size?: number;
}

export interface DriverListResponse {
  data: DriverResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface VehicleRequest {
  license_plate: string;
  make: string;
  model: string;
  year: number;
  vehicle_type: VehicleType;
  color?: string;
  capacity: number;
  status: VehicleStatus;
}

export interface VehicleResponse {
  id: string;
  license_plate: string;
  make: string;
  model: string;
  year: number;
  vehicle_type: VehicleType;
  color: string;
  capacity: number;
  status: VehicleStatus;
  mileage: number;
  last_maintenance: string;
  created_at: string;
  updated_at: string;
}

export interface VehicleListParams {
  status?: VehicleStatus;
  vehicle_type?: VehicleType;
  driver_id?: string;
  page?: number;
  page_size?: number;
}

export interface VehicleListResponse {
  data: VehicleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AssignmentRequest {
  booking_id: string;
  driver_id: string;
  estimated_pickup_time?: string;
  estimated_duration?: number;
  notes?: string;
}

export interface AssignmentResponse {
  id: string;
  booking_id: string;
  driver_id: string;
  status: AssignmentStatus;
  assigned_at: string;
  accepted_at: string;
  pickup_time: string;
  dropoff_time: string;
  estimated_pickup_time: string;
  estimated_duration: number;
  actual_duration: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface AssignmentListParams {
  status?: AssignmentStatus[];
  driver_id?: string;
  booking_id?: string;
  page?: number;
  page_size?: number;
}

export interface AssignmentListResponse {
  data: AssignmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_bookings: number;
  active_drivers: number;
  revenue: number;
  completed_trips: number;
  avg_trip_time: number;
  customer_satisfaction: number;
}

export const BOOKING_STATUS_OPTIONS = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'] as const;
export type BookingStatus = typeof BOOKING_STATUS_OPTIONS[number];

export const DRIVER_STATUS_OPTIONS = ['active', 'inactive', 'available', 'busy', 'offline'] as const;
export type DriverStatus = typeof DRIVER_STATUS_OPTIONS[number];

export const VEHICLE_TYPE_OPTIONS = ['car', 'van', 'truck', 'motorcycle'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];

export const VEHICLE_STATUS_OPTIONS = ['active', 'maintenance', 'out_of_service'] as const;
export type VehicleStatus = typeof VEHICLE_STATUS_OPTIONS[number];

export const ASSIGNMENT_STATUS_OPTIONS = ['pending', 'accepted', 'in_progress', 'completed', 'cancelled'] as const;
export type AssignmentStatus = typeof ASSIGNMENT_STATUS_OPTIONS[number];

export const DASHBOARD_PERIOD_OPTIONS = ['today', 'week', 'month'] as const;
export type DashboardPeriod = typeof DASHBOARD_PERIOD_OPTIONS[number];