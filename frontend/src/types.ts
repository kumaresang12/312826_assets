export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface VehicleRequest {
  license_plate: string;
  make: string;
  model: string;
  year: number;
  vehicle_type: 'truck' | 'van' | 'trailer' | 'semi';
  capacity_kg: number;
  fuel_type?: 'diesel' | 'gasoline' | 'electric' | 'hybrid';
  status?: 'active' | 'maintenance' | 'inactive';
  current_mileage?: number;
}

export interface VehicleResponse {
  id: string;
  license_plate: string;
  make: string;
  model: string;
  year: number;
  vehicle_type: 'truck' | 'van' | 'trailer' | 'semi';
  capacity_kg: number;
  fuel_type?: 'diesel' | 'gasoline' | 'electric' | 'hybrid';
  status: 'active' | 'maintenance' | 'inactive';
  current_mileage: number;
  created_at: string;
  updated_at: string;
}

export interface DriverRequest {
  first_name: string;
  last_name: string;
  license_number: string;
  license_class: 'CDL_A' | 'CDL_B' | 'CDL_C' | 'Regular';
  license_expiry?: string;
  phone: string;
  email: string;
  status?: 'available' | 'assigned' | 'off_duty' | 'inactive';
  hire_date?: string;
}

export interface DriverResponse {
  id: string;
  first_name: string;
  last_name: string;
  license_number: string;
  license_class: 'CDL_A' | 'CDL_B' | 'CDL_C' | 'Regular';
  license_expiry?: string;
  phone: string;
  email: string;
  status: 'available' | 'assigned' | 'off_duty' | 'inactive';
  hire_date?: string;
  created_at: string;
  updated_at: string;
}

export interface RouteRequest {
  route_name: string;
  start_location: string;
  end_location: string;
  driver_id: string;
  vehicle_id: string;
  scheduled_start?: string;
  estimated_duration_minutes?: number;
  distance_km?: number;
  status?: 'planned' | 'active' | 'completed' | 'cancelled';
  notes?: string;
}

export interface RouteResponse {
  id: string;
  route_name: string;
  start_location: string;
  end_location: string;
  driver_id: string;
  vehicle_id: string;
  scheduled_start?: string;
  actual_start?: string;
  estimated_duration_minutes?: number;
  actual_duration_minutes?: number;
  distance_km?: number;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceRequest {
  vehicle_id: string;
  maintenance_type: 'preventive' | 'corrective' | 'inspection';
  description: string;
  scheduled_date?: string;
  estimated_cost?: number;
  priority?: 'low' | 'medium' | 'high' | 'critical';
  status?: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  technician_notes?: string;
}

export interface MaintenanceResponse {
  id: string;
  vehicle_id: string;
  maintenance_type: 'preventive' | 'corrective' | 'inspection';
  description: string;
  scheduled_date?: string;
  completed_date?: string;
  estimated_cost?: number;
  actual_cost?: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  technician_notes?: string;
  created_at: string;
  updated_at: string;
}

export interface VehicleListParams {
  status?: string;
  vehicle_type?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface DriverListParams {
  status?: string;
  license_class?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface RouteListParams {
  status?: string;
  driver_id?: string;
  vehicle_id?: string;
  page?: number;
  page_size?: number;
}

export interface MaintenanceListParams {
  status?: string;
  vehicle_id?: string;
  maintenance_type?: string;
  page?: number;
  page_size?: number;
}

export interface VehicleListResponse {
  items: VehicleResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface DriverListResponse {
  items: DriverResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface RouteListResponse {
  items: RouteResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface MaintenanceListResponse {
  items: MaintenanceResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface HealthResponse {
  status: string;
}

export const VEHICLE_TYPE_OPTIONS = ['truck', 'van', 'trailer', 'semi'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];

export const FUEL_TYPE_OPTIONS = ['diesel', 'gasoline', 'electric', 'hybrid'] as const;
export type FuelType = typeof FUEL_TYPE_OPTIONS[number];

export const VEHICLE_STATUS_OPTIONS = ['active', 'maintenance', 'inactive'] as const;
export type VehicleStatus = typeof VEHICLE_STATUS_OPTIONS[number];

export const DRIVER_STATUS_OPTIONS = ['available', 'assigned', 'off_duty', 'inactive'] as const;
export type DriverStatus = typeof DRIVER_STATUS_OPTIONS[number];

export const LICENSE_CLASS_OPTIONS = ['CDL_A', 'CDL_B', 'CDL_C', 'Regular'] as const;
export type LicenseClass = typeof LICENSE_CLASS_OPTIONS[number];

export const ROUTE_STATUS_OPTIONS = ['planned', 'active', 'completed', 'cancelled'] as const;
export type RouteStatus = typeof ROUTE_STATUS_OPTIONS[number];

export const MAINTENANCE_TYPE_OPTIONS = ['preventive', 'corrective', 'inspection'] as const;
export type MaintenanceType = typeof MAINTENANCE_TYPE_OPTIONS[number];

export const MAINTENANCE_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type MaintenanceStatus = typeof MAINTENANCE_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];