export const BOOKING_STATUS_OPTIONS = ['pending', 'confirmed', 'assigned', 'in_progress', 'completed', 'cancelled'] as const;
export type BookingStatus = typeof BOOKING_STATUS_OPTIONS[number];
export const BOOKING_UPDATE_STATUS_OPTIONS = ['pending', 'confirmed', 'cancelled'] as const;
export type BookingUpdateStatus = typeof BOOKING_UPDATE_STATUS_OPTIONS[number];
export const VEHICLE_TYPE_OPTIONS = ['sedan', 'suv', 'van', 'truck'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];
export const DRIVER_STATUS_OPTIONS = ['available', 'on_duty', 'busy', 'offline'] as const;
export type DriverStatus = typeof DRIVER_STATUS_OPTIONS[number];
export const TRIP_STATUS_OPTIONS = ['assigned', 'en_route_pickup', 'arrived_pickup', 'in_transit', 'arrived_dropoff', 'completed', 'cancelled'] as const;
export type TripStatus = typeof TRIP_STATUS_OPTIONS[number];
export const TRIP_UPDATE_STATUS_OPTIONS = ['en_route_pickup', 'arrived_pickup', 'in_transit', 'arrived_dropoff', 'completed', 'cancelled'] as const;
export type TripUpdateStatus = typeof TRIP_UPDATE_STATUS_OPTIONS[number];
export const VEHICLE_STATUS_OPTIONS = ['active', 'maintenance', 'inactive'] as const;
export type VehicleStatus = typeof VEHICLE_STATUS_OPTIONS[number];
export interface BookingResponse {
  id: string;
  booking_number: string;
  customer_id: string;
  customer_name: string;
  pickup_address: string;
  pickup_latitude: number;
  pickup_longitude: number;
  dropoff_address: string;
  dropoff_latitude: number;
  dropoff_longitude: number;
  scheduled_pickup_time: string;
  vehicle_type: VehicleType;
  passenger_count: number;
  special_instructions: string;
  status: BookingStatus;
  estimated_fare: number;
  estimated_distance_km: number;
  estimated_duration_minutes: number;
  created_at: string;
  updated_at: string;
}
export interface BookingCreate {
  customer_id: string;
  pickup_address: string;
  pickup_latitude: number;
  pickup_longitude: number;
  dropoff_address: string;
  dropoff_latitude: number;
  dropoff_longitude: number;
  scheduled_pickup_time: string;
  vehicle_type: VehicleType;
  passenger_count?: number;
  special_instructions?: string;
}
export interface BookingUpdate {
  pickup_address?: string;
  pickup_latitude?: number;
  pickup_longitude?: number;
  dropoff_address?: string;
  dropoff_latitude?: number;
  dropoff_longitude?: number;
  scheduled_pickup_time?: string;
  vehicle_type?: VehicleType;
  passenger_count?: number;
  special_instructions?: string;
  status?: BookingUpdateStatus;
}
export interface BookingListParams {
  status?: string;
  customer_id?: string;
  scheduled_date_from?: string;
  scheduled_date_to?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface BookingListResponse {
  items: BookingResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DriverResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  license_number: string;
  status: DriverStatus;
  rating: number;
  total_trips: number;
  trips_today: number;
  acceptance_rate: number;
  current_latitude: number | null;
  current_longitude: number | null;
  vehicle_id: string | null;
  vehicle_license_plate: string | null;
  vehicle_type: VehicleType | null;
  created_at: string;
  updated_at: string;
}
export interface DriverCreate {
  name: string;
  email: string;
  phone: string;
  license_number: string;
  vehicle_id?: string;
}
export interface DriverUpdate {
  name?: string;
  email?: string;
  phone?: string;
  license_number?: string;
  vehicle_id?: string;
  status?: DriverStatus;
}
export interface DriverListParams {
  status?: string;
  search?: string;
  min_rating?: number;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DriverListResponse {
  items: DriverResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TripResponse {
  id: string;
  trip_number: string;
  booking_id: string;
  booking_number: string;
  driver_id: string;
  driver_name: string;
  customer_name: string;
  pickup_address: string;
  dropoff_address: string;
  scheduled_pickup_time: string;
  status: TripStatus;
  assigned_at: string;
  pickup_started_at: string | null;
  pickup_arrived_at: string | null;
  trip_started_at: string | null;
  trip_completed_at: string | null;
  estimated_arrival_time: string | null;
  actual_fare: number | null;
  actual_distance_km: number | null;
  proof_signature_url: string | null;
  proof_photo_url: string | null;
  proof_recipient_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TripListParams {
  status?: string;
  driver_id?: string;
  booking_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TripListResponse {
  items: TripResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  default_address: string | null;
  total_bookings: number;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreate {
  name: string;
  email: string;
  phone: string;
  default_address?: string;
}
export interface CustomerUpdate {
  name?: string;
  email?: string;
  phone?: string;
  default_address?: string;
}
export interface CustomerListParams {
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface CustomerListResponse {
  items: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface VehicleResponse {
  id: string;
  license_plate: string;
  type: VehicleType;
  make: string;
  model: string;
  year: number;
  color: string | null;
  capacity: number;
  status: VehicleStatus;
  assigned_driver_id: string | null;
  assigned_driver_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface VehicleCreate {
  license_plate: string;
  type: VehicleType;
  make: string;
  model: string;
  year: number;
  color?: string;
  capacity?: number;
}
export interface VehicleUpdate {
  license_plate?: string;
  type?: VehicleType;
  make?: string;
  model?: string;
  year?: number;
  color?: string;
  capacity?: number;
  status?: VehicleStatus;
}
export interface VehicleListParams {
  type?: string;
  status?: string;
  driver_id?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface VehicleListResponse {
  items: VehicleResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface RatingResponse {
  id: string;
  trip_id: string;
  trip_number: string;
  driver_id: string;
  driver_name: string;
  customer_id: string;
  customer_name: string;
  score: number;
  comment: string | null;
  created_at: string;
}
export interface RatingCreate {
  trip_id: string;
  score: number;
  comment?: string;
}
export interface RatingListParams {
  trip_id?: string;
  driver_id?: string;
  customer_id?: string;
  min_score?: number;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface RatingListResponse {
  items: RatingResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_bookings: number;
  active_trips: number;
  completed_trips: number;
  available_drivers: number;
  busy_drivers: number;
  avg_dispatch_time_seconds: number;
  avg_rating: number;
  bookings_by_status: Record<string, number>;
  trips_by_status: Record<string, number>;
}
export interface FareEstimate {
  estimated_fare: number;
  distance_km: number;
  estimated_duration_minutes: number;
}
export interface AvailableDriverScore {
  driver: DriverResponse;
  distance_km: number;
  proximity_score: number;
  utilization_score: number;
  rating_score: number;
  acceptance_score: number;
  total_score: number;
}