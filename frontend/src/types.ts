export const ROUTE_TEMPLATE_TYPE_OPTIONS = ['delivery', 'pickup', 'mixed', 'shuttle'] as const;
export type RouteTemplateType = typeof ROUTE_TEMPLATE_TYPE_OPTIONS[number];
export const VEHICLE_TYPE_OPTIONS = ['van', 'truck', 'semi_trailer', 'refrigerated'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];
export const LICENSE_CLASS_OPTIONS = ['B', 'C', 'CE', 'D', 'DE'] as const;
export type LicenseClass = typeof LICENSE_CLASS_OPTIONS[number];
export const OPERATING_DAY_OPTIONS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type OperatingDay = typeof OPERATING_DAY_OPTIONS[number];
export const STOP_TYPE_OPTIONS = ['warehouse', 'customer', 'depot', 'hub'] as const;
export type StopType = typeof STOP_TYPE_OPTIONS[number];
export const VEHICLE_STATUS_OPTIONS = ['available', 'assigned', 'in_transit', 'maintenance', 'out_of_service'] as const;
export type VehicleStatus = typeof VEHICLE_STATUS_OPTIONS[number];
export const DRIVER_STATUS_OPTIONS = ['available', 'assigned', 'on_duty', 'off_duty', 'on_leave'] as const;
export type DriverStatus = typeof DRIVER_STATUS_OPTIONS[number];
export const ROUTE_INSTANCE_STATUS_OPTIONS = ['draft', 'assigned', 'dispatched', 'in_progress', 'completed', 'cancelled'] as const;
export type RouteInstanceStatus = typeof ROUTE_INSTANCE_STATUS_OPTIONS[number];

export interface Stop {
  id: string;
  name: string;
  address: string;
  type: StopType;
  contact_name: string | null;
  contact_phone: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface StopCreate {
  name: string;
  address: string;
  type: StopType;
  contact_name?: string | null;
  contact_phone?: string | null;
  notes?: string | null;
}

export interface StopUpdate {
  name?: string;
  address?: string;
  type?: StopType;
  contact_name?: string | null;
  contact_phone?: string | null;
  is_active?: boolean;
  notes?: string | null;
}

export interface StopListResponse {
  items: Stop[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface StopListParams {
  search?: string;
  type?: StopType;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}

export interface Vehicle {
  id: string;
  registration_number: string;
  type: VehicleType;
  capacity_weight_kg: number;
  capacity_volume_m3: number;
  make: string | null;
  model: string | null;
  year: number | null;
  status: VehicleStatus;
  next_maintenance_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface VehicleCreate {
  registration_number: string;
  type: VehicleType;
  capacity_weight_kg: number;
  capacity_volume_m3: number;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  next_maintenance_date?: string | null;
  notes?: string | null;
}

export interface VehicleUpdate {
  registration_number?: string;
  type?: VehicleType;
  capacity_weight_kg?: number;
  capacity_volume_m3?: number;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  status?: VehicleStatus;
  next_maintenance_date?: string | null;
  notes?: string | null;
}

export interface VehicleListResponse {
  items: Vehicle[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface VehicleListParams {
  search?: string;
  type?: VehicleType;
  status?: VehicleStatus;
  min_capacity_weight?: number;
  min_capacity_volume?: number;
  available_date?: string;
  page?: number;
  page_size?: number;
}

export interface Driver {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  license_number: string;
  license_class: LicenseClass;
  license_expiry_date: string;
  certifications: string[];
  phone: string | null;
  email: string | null;
  status: DriverStatus;
  max_daily_hours: number;
  max_weekly_hours: number;
  hours_worked_today: number;
  hours_worked_this_week: number;
  hours_remaining_today: number;
  hours_remaining_this_week: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DriverCreate {
  first_name: string;
  last_name: string;
  license_number: string;
  license_class: LicenseClass;
  license_expiry_date: string;
  certifications?: string[];
  phone?: string | null;
  email?: string | null;
  max_daily_hours?: number;
  max_weekly_hours?: number;
  notes?: string | null;
}

export interface DriverUpdate {
  first_name?: string;
  last_name?: string;
  license_number?: string;
  license_class?: LicenseClass;
  license_expiry_date?: string;
  certifications?: string[];
  phone?: string | null;
  email?: string | null;
  status?: DriverStatus;
  max_daily_hours?: number;
  max_weekly_hours?: number;
  hours_worked_today?: number;
  hours_worked_this_week?: number;
  notes?: string | null;
}

export interface DriverListResponse {
  items: Driver[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DriverListParams {
  search?: string;
  license_class?: LicenseClass;
  status?: DriverStatus;
  certification?: string;
  available_date?: string;
  page?: number;
  page_size?: number;
}

export interface RouteTemplate {
  id: string;
  name: string;
  type: RouteTemplateType;
  estimated_duration_minutes: number;
  required_vehicle_type: VehicleType;
  required_capacity_weight: number | null;
  required_capacity_volume: number | null;
  required_license_class: LicenseClass;
  required_certifications: string[];
  operating_days: string[];
  default_start_time: string;
  is_active: boolean;
  notes: string | null;
  stops: Stop[];
  stop_count: number;
  created_at: string;
  updated_at: string;
}

export interface RouteTemplateCreate {
  name: string;
  type: RouteTemplateType;
  estimated_duration_minutes: number;
  required_vehicle_type: VehicleType;
  required_capacity_weight?: number | null;
  required_capacity_volume?: number | null;
  required_license_class: LicenseClass;
  required_certifications?: string[];
  operating_days: OperatingDay[];
  default_start_time?: string;
  stop_ids: string[];
  notes?: string | null;
}

export interface RouteTemplateUpdate {
  name?: string;
  type?: RouteTemplateType;
  estimated_duration_minutes?: number;
  required_vehicle_type?: VehicleType;
  required_capacity_weight?: number | null;
  required_capacity_volume?: number | null;
  required_license_class?: LicenseClass;
  required_certifications?: string[];
  operating_days?: OperatingDay[];
  default_start_time?: string;
  stop_ids?: string[];
  is_active?: boolean;
  notes?: string | null;
}

export interface RouteTemplateListResponse {
  items: RouteTemplate[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface RouteTemplateListParams {
  search?: string;
  type?: RouteTemplateType;
  operating_day?: OperatingDay;
  is_active?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface RouteInstance {
  id: string;
  route_number: string;
  template_id: string;
  template_name: string;
  template_type: RouteTemplateType;
  execution_date: string;
  start_time: string;
  estimated_duration_minutes: number;
  status: RouteInstanceStatus;
  vehicle_id: string | null;
  vehicle: Vehicle | null;
  driver_id: string | null;
  driver: Driver | null;
  stops: Stop[];
  stop_count: number;
  dispatch_notes: string | null;
  dispatched_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RouteInstanceCreate {
  template_id: string;
  execution_date: string;
  start_time: string;
  estimated_duration_minutes?: number | null;
  notes?: string | null;
}

export interface RouteInstanceUpdate {
  execution_date?: string;
  start_time?: string;
  estimated_duration_minutes?: number | null;
  notes?: string | null;
}

export interface RouteInstanceListResponse {
  items: RouteInstance[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface RouteInstanceListParams {
  search?: string;
  status?: RouteInstanceStatus;
  execution_date_from?: string;
  execution_date_to?: string;
  template_id?: string;
  vehicle_id?: string;
  driver_id?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface RoutesByStatus {
  draft: number;
  assigned: number;
  dispatched: number;
  in_progress: number;
  completed: number;
  cancelled: number;
}

export interface DashboardStats {
  routes_by_status: RoutesByStatus;
  total_routes: number;
  todays_routes: number;
  vehicles_available: number;
  vehicles_assigned: number;
  vehicles_in_maintenance: number;
  drivers_available: number;
  drivers_assigned: number;
  drivers_on_leave: number;
  upcoming_routes: RouteInstance[];
}

export interface DashboardStatsParams {
  date_from?: string;
  date_to?: string;
}