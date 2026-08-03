export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface RouteResponse {
  id: string;
  route_number: string;
  status: 'DRAFT' | 'OPTIMIZING' | 'OPTIMIZED' | 'DISPATCHED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  planned_date: string;
  vehicle_id: string | null;
  driver_id: string | null;
  total_stops: number;
  total_distance_km: number;
  estimated_duration_hours: number;
  total_weight_kg: number;
  total_volume_m3: number;
  optimization_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface RouteListResponse {
  items: RouteResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateRouteRequest {
  planned_date: string;
  order_ids: string[];
  vehicle_id?: string | null;
  driver_id?: string | null;
}

export interface UpdateRouteRequest {
  planned_date?: string;
  vehicle_id?: string | null;
  driver_id?: string | null;
  status?: 'DRAFT' | 'CANCELLED';
}

export interface OrderResponse {
  id: string;
  order_number: string;
  customer_name: string;
  delivery_address: string;
  delivery_city: string;
  delivery_postcode: string;
  latitude: number | null;
  longitude: number | null;
  status: 'PENDING' | 'ASSIGNED' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  delivery_date: string;
  delivery_time_window_start: string | null;
  delivery_time_window_end: string | null;
  weight_kg: number;
  volume_m3: number;
  pallet_positions: number;
  special_requirements: string | null;
  route_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderListResponse {
  items: OrderResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateOrderRequest {
  customer_name: string;
  delivery_address: string;
  delivery_city: string;
  delivery_postcode: string;
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  delivery_date: string;
  delivery_time_window_start?: string | null;
  delivery_time_window_end?: string | null;
  weight_kg: number;
  volume_m3: number;
  pallet_positions: number;
  special_requirements?: string | null;
}

export interface UpdateOrderRequest {
  customer_name?: string;
  delivery_address?: string;
  delivery_city?: string;
  delivery_postcode?: string;
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  delivery_date?: string;
  delivery_time_window_start?: string | null;
  delivery_time_window_end?: string | null;
  weight_kg?: number;
  volume_m3?: number;
  pallet_positions?: number;
  special_requirements?: string | null;
  status?: 'PENDING' | 'CANCELLED';
}

export interface VehicleResponse {
  id: string;
  registration: string;
  vehicle_type: 'VAN' | 'TRUCK';
  status: 'AVAILABLE' | 'ASSIGNED' | 'IN_USE' | 'MAINTENANCE';
  max_weight_kg: number;
  max_volume_m3: number;
  max_pallet_positions: number;
  hazmat_capable: boolean;
  daily_cost: number;
  cost_per_km: number;
  cost_per_hour: number;
  created_at: string;
  updated_at: string;
}

export interface CreateVehicleRequest {
  registration: string;
  vehicle_type: 'VAN' | 'TRUCK';
  max_weight_kg: number;
  max_volume_m3: number;
  max_pallet_positions: number;
  hazmat_capable?: boolean;
  daily_cost: number;
  cost_per_km: number;
  cost_per_hour: number;
}

export interface UpdateVehicleRequest {
  registration?: string;
  status?: 'AVAILABLE' | 'ASSIGNED' | 'IN_USE' | 'MAINTENANCE';
  hazmat_capable?: boolean;
  daily_cost?: number;
  cost_per_km?: number;
  cost_per_hour?: number;
}

export interface DriverResponse {
  id: string;
  name: string;
  license_type: 'B' | 'C1' | 'C';
  status: 'AVAILABLE' | 'ASSIGNED' | 'OFF_DUTY' | 'ON_LEAVE';
  experience_years: number;
  max_hours_daily: number;
  max_hours_weekly: number;
  phone: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateDriverRequest {
  name: string;
  license_type: 'B' | 'C1' | 'C';
  experience_years?: number;
  max_hours_daily?: number;
  max_hours_weekly?: number;
  phone?: string | null;
  email?: string | null;
}

export interface UpdateDriverRequest {
  name?: string;
  license_type?: 'B' | 'C1' | 'C';
  status?: 'AVAILABLE' | 'ASSIGNED' | 'OFF_DUTY' | 'ON_LEAVE';
  experience_years?: number;
  max_hours_daily?: number;
  max_hours_weekly?: number;
  phone?: string | null;
  email?: string | null;
}

export interface FleetResponse {
  vehicles: VehicleResponse[];
  drivers: DriverResponse[];
  summary: {
    total_vehicles: number;
    available_vehicles: number;
    total_drivers: number;
    available_drivers: number;
  };
}

export interface RouteListParams {
  status?: string;
  driver_id?: string;
  vehicle_id?: string;
  date?: string;
  page?: number;
  page_size?: number;
}

export interface OrderListParams {
  status?: string;
  priority?: string[];
  delivery_date?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface FleetListParams {
  vehicle_type?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export const ROUTE_STATUS_OPTIONS = ['DRAFT', 'OPTIMIZING', 'OPTIMIZED', 'DISPATCHED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;
export type RouteStatus = typeof ROUTE_STATUS_OPTIONS[number];

export const ORDER_STATUS_OPTIONS = ['PENDING', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const VEHICLE_TYPE_OPTIONS = ['VAN', 'TRUCK'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];

export const VEHICLE_STATUS_OPTIONS = ['AVAILABLE', 'ASSIGNED', 'IN_USE', 'MAINTENANCE'] as const;
export type VehicleStatus = typeof VEHICLE_STATUS_OPTIONS[number];

export const LICENSE_TYPE_OPTIONS = ['B', 'C1', 'C'] as const;
export type LicenseType = typeof LICENSE_TYPE_OPTIONS[number];

export const DRIVER_STATUS_OPTIONS = ['AVAILABLE', 'ASSIGNED', 'OFF_DUTY', 'ON_LEAVE'] as const;
export type DriverStatus = typeof DRIVER_STATUS_OPTIONS[number];