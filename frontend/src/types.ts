export const USER_ROLE_OPTIONS = ['admin', 'manager', 'senior_dispatcher', 'dispatcher', 'driver', 'viewer'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const DRIVER_STATUS_OPTIONS = ['available', 'busy', 'offline', 'on_break'] as const;
export type DriverStatus = typeof DRIVER_STATUS_OPTIONS[number];
export const VEHICLE_TYPE_OPTIONS = ['sedan', 'suv', 'van', 'truck'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];
export const TRANSPORT_STATUS_OPTIONS = ['pending', 'assigned', 'in_progress', 'completed', 'cancelled'] as const;
export type TransportStatus = typeof TRANSPORT_STATUS_OPTIONS[number];
export const TRANSPORT_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TransportPriority = typeof TRANSPORT_PRIORITY_OPTIONS[number];
export const AUDIT_ACTION_TYPE_OPTIONS = ['assign', 'reassign', 'force_assign', 'cancel'] as const;
export type AuditActionType = typeof AUDIT_ACTION_TYPE_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  user?: UserProfileResponse;
}
export interface UserProfileResponse {
  id?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  permissions?: string[];
  status?: UserStatus;
  created_at?: string;
}
export interface UserListResponse {
  items?: UserResponse[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}
export interface UserResponse {
  id?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  status?: UserStatus;
  created_at?: string;
  updated_at?: string;
}
export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  status?: UserStatus;
}
export interface UpdateUserRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  status?: UserStatus;
}
export interface DriverListResponse {
  items?: DriverResponse[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}
export interface DriverResponse {
  id?: string;
  user_id?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  status?: DriverStatus;
  vehicle_type?: VehicleType;
  vehicle_plate?: string;
  current_location?: string;
  active_transport_id?: string | null;
  created_at?: string;
  updated_at?: string;
}
export interface CreateDriverRequest {
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  vehicle_type: VehicleType;
  vehicle_plate: string;
  current_location?: string;
}
export interface UpdateDriverRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  vehicle_type?: VehicleType;
  vehicle_plate?: string;
  current_location?: string;
}
export interface UpdateDriverStatusRequest {
  status: DriverStatus;
}
export interface TransportListResponse {
  items?: TransportResponse[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}
export interface TransportResponse {
  id?: string;
  transport_number?: string;
  customer_name?: string;
  customer_phone?: string;
  pickup_address?: string;
  dropoff_address?: string;
  scheduled_time?: string;
  status?: TransportStatus;
  priority?: TransportPriority;
  notes?: string | null;
  assigned_driver_id?: string | null;
  assigned_driver_name?: string | null;
  assigned_by_id?: string | null;
  assigned_at?: string | null;
  created_at?: string;
  updated_at?: string;
}
export interface TransportDetailResponse {
  id?: string;
  transport_number?: string;
  customer_name?: string;
  customer_phone?: string;
  pickup_address?: string;
  dropoff_address?: string;
  scheduled_time?: string;
  status?: TransportStatus;
  priority?: TransportPriority;
  notes?: string | null;
  assigned_driver?: DriverResponse | null;
  assigned_by_id?: string | null;
  assigned_at?: string | null;
  assignment_history?: AssignmentHistoryItem[];
  created_at?: string;
  updated_at?: string;
}
export interface AssignmentHistoryItem {
  id?: string;
  action?: AuditActionType;
  previous_driver_id?: string | null;
  previous_driver_name?: string | null;
  new_driver_id?: string | null;
  new_driver_name?: string | null;
  performed_by_id?: string;
  performed_by_name?: string;
  reason?: string | null;
  created_at?: string;
}
export interface CreateTransportRequest {
  customer_name: string;
  customer_phone: string;
  pickup_address: string;
  dropoff_address: string;
  scheduled_time: string;
  priority?: TransportPriority;
  notes?: string;
}
export interface UpdateTransportRequest {
  customer_name?: string;
  customer_phone?: string;
  pickup_address?: string;
  dropoff_address?: string;
  scheduled_time?: string;
  priority?: TransportPriority;
  notes?: string;
}
export interface AssignDriverRequest {
  driver_id: string;
  force_assign?: boolean;
}
export interface ReassignTransportRequest {
  driver_id: string;
  reason?: string;
  force_assign?: boolean;
}
export interface CancelTransportRequest {
  reason: string;
}
export interface AuditLogListResponse {
  items?: AuditLogResponse[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}
export interface AuditLogResponse {
  id?: string;
  action_type?: AuditActionType;
  transport_id?: string;
  transport_number?: string;
  previous_driver_id?: string | null;
  previous_driver_name?: string | null;
  new_driver_id?: string | null;
  new_driver_name?: string | null;
  performed_by_id?: string;
  performed_by_name?: string;
  reason?: string | null;
  created_at?: string;
}
export interface DashboardStatsResponse {
  pending_transports?: number;
  assigned_transports?: number;
  in_progress_transports?: number;
  completed_today?: number;
  available_drivers?: number;
  busy_drivers?: number;
  offline_drivers?: number;
  urgent_pending?: number;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  page?: number;
  page_size?: number;
}
export interface DriverListParams {
  search?: string;
  status?: DriverStatus;
  vehicle_type?: VehicleType;
  page?: number;
  page_size?: number;
}
export interface TransportListParams {
  search?: string;
  status?: TransportStatus;
  priority?: TransportPriority;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface AuditLogListParams {
  action_type?: AuditActionType;
  user_id?: string;
  transport_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}