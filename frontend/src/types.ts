export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const VEHICLE_TYPE_OPTIONS = ['van', 'truck', 'motorcycle'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];

export const FUEL_TYPE_OPTIONS = ['gasoline', 'diesel', 'electric', 'hybrid'] as const;
export type FuelType = typeof FUEL_TYPE_OPTIONS[number];

export const VEHICLE_STATUS_OPTIONS = ['active', 'maintenance', 'inactive'] as const;
export type VehicleStatus = typeof VEHICLE_STATUS_OPTIONS[number];

export interface VehicleRequest {
  license_plate: string;
  vehicle_type: VehicleType;
  vin: string;
  make?: string;
  model?: string;
  year?: number;
  capacity_kg?: number;
  fuel_type?: FuelType;
  status?: VehicleStatus;
  depot_id: string;
  notes?: string;
}

export interface VehicleResponse {
  id: string;
  license_plate: string;
  vehicle_type: VehicleType;
  vin: string;
  make?: string;
  model?: string;
  year?: number;
  capacity_kg?: number;
  fuel_type?: FuelType;
  status: VehicleStatus;
  depot_id: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface VehicleListParams {
  search?: string;
  vehicle_type?: VehicleType;
  status?: VehicleStatus;
  depot_id?: string;
  sort_by?: 'license_plate' | 'vehicle_type' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface VehicleListResponse {
  items: VehicleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const DRIVER_STATUS_OPTIONS = ['active', 'on_shift', 'off_shift', 'inactive'] as const;
export type DriverStatus = typeof DRIVER_STATUS_OPTIONS[number];

export interface DriverRequest {
  name: string;
  employee_id: string;
  license_number: string;
  license_expiry?: string;
  phone: string;
  email?: string;
  status?: DriverStatus;
  hire_date?: string;
  notes?: string;
}

export interface DriverResponse {
  id: string;
  name: string;
  employee_id: string;
  license_number: string;
  license_expiry?: string;
  phone: string;
  email?: string;
  status: DriverStatus;
  hire_date?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface DriverListParams {
  search?: string;
  status?: DriverStatus;
  sort_by?: 'name' | 'employee_id' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DriverListResponse {
  items: DriverResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const DELIVERY_STATUS_OPTIONS = ['pending', 'assigned', 'in_transit', 'delivered', 'failed'] as const;
export type DeliveryStatus = typeof DELIVERY_STATUS_OPTIONS[number];

export interface DeliveryRequest {
  customer_name: string;
  customer_phone?: string;
  delivery_address: string;
  delivery_city?: string;
  delivery_postal_code?: string;
  delivery_date: string;
  time_window_start?: string;
  time_window_end?: string;
  package_count?: number;
  weight_kg?: number;
  special_instructions?: string;
  driver_id?: string;
  vehicle_id?: string;
  status?: DeliveryStatus;
}

export interface DeliveryResponse {
  id: string;
  delivery_number: string;
  customer_name: string;
  customer_phone?: string;
  delivery_address: string;
  delivery_city?: string;
  delivery_postal_code?: string;
  delivery_date: string;
  time_window_start?: string;
  time_window_end?: string;
  package_count?: number;
  weight_kg?: number;
  special_instructions?: string;
  driver_id?: string;
  vehicle_id?: string;
  status: DeliveryStatus;
  delivered_at?: string;
  proof_of_delivery_url?: string;
  created_at: string;
  updated_at: string;
}

export interface DeliveryListParams {
  search?: string;
  status?: DeliveryStatus;
  driver_id?: string;
  vehicle_id?: string;
  delivery_date?: string;
  sort_by?: 'delivery_number' | 'status' | 'delivery_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DeliveryListResponse {
  items: DeliveryResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TrackingResponse {
  id: string;
  vehicle_id: string;
  driver_id?: string;
  delivery_id?: string;
  latitude: number;
  longitude: number;
  speed_kmh?: number;
  heading?: number;
  timestamp: string;
}

export interface TrackingListParams {
  vehicle_id?: string;
  driver_id?: string;
  delivery_id?: string;
  from_time?: string;
  to_time?: string;
}

export interface TrackingListResponse {
  items: TrackingResponse[];
}

export interface HealthResponse {
  status: string;
}

export type CreateVehicleInput = VehicleRequest;
export type UpdateVehicleInput = VehicleRequest;
export type CreateDriverInput = DriverRequest;
export type UpdateDriverInput = DriverRequest;
export type CreateDeliveryInput = DeliveryRequest;
export type UpdateDeliveryInput = DeliveryRequest;