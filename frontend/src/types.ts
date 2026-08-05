export const TRAVEL_REQUEST_STATUS_OPTIONS = ['DRAFT', 'PENDING_VALIDATION', 'PENDING_MANAGER', 'PENDING_FINANCE', 'PENDING_SENIOR', 'APPROVED', 'REJECTED', 'CANCELLED'] as const;
export type TravelRequestStatus = typeof TRAVEL_REQUEST_STATUS_OPTIONS[number];
export const FLIGHT_PREFERENCE_OPTIONS = ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS'] as const;
export type FlightPreference = typeof FLIGHT_PREFERENCE_OPTIONS[number];
export const APPROVAL_STATUS_OPTIONS = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];
export const APPROVAL_TYPE_OPTIONS = ['MANAGER', 'FINANCE', 'SENIOR_HR'] as const;
export type ApprovalType = typeof APPROVAL_TYPE_OPTIONS[number];
export const ACTION_TYPE_OPTIONS = ['CREATED', 'SUBMITTED', 'VALIDATED', 'APPROVED', 'REJECTED', 'ESCALATED', 'BOOKED', 'CANCELLED'] as const;
export type ActionType = typeof ACTION_TYPE_OPTIONS[number];
export interface TravelRequestCreate {
  employee_id: string;
  departure_date: string;
  return_date: string;
  origin_city: string;
  origin_state: string;
  destination_city: string;
  destination_state: string;
  business_purpose: string;
  cost_center: string;
  project_code?: string | null;
  estimated_flight_cost: number;
  estimated_hotel_cost: number;
  estimated_car_cost?: number | null;
  flight_preference?: FlightPreference;
  hotel_required?: boolean;
  car_required?: boolean;
}
export interface TravelRequestUpdate {
  departure_date?: string;
  return_date?: string;
  origin_city?: string;
  origin_state?: string;
  destination_city?: string;
  destination_state?: string;
  business_purpose?: string;
  cost_center?: string;
  project_code?: string | null;
  estimated_flight_cost?: number;
  estimated_hotel_cost?: number;
  estimated_car_cost?: number | null;
  flight_preference?: FlightPreference;
  hotel_required?: boolean;
  car_required?: boolean;
}
export interface TravelRequestResponse {
  id: string;
  request_number: string;
  employee_id: string;
  employee_name: string;
  employee_email: string;
  department: string;
  departure_date: string;
  return_date: string;
  origin_city: string;
  origin_state: string;
  destination_city: string;
  destination_state: string;
  business_purpose: string;
  cost_center: string;
  project_code: string | null;
  estimated_flight_cost: number;
  estimated_hotel_cost: number;
  estimated_car_cost: number | null;
  estimated_total: number;
  flight_preference: FlightPreference;
  hotel_required: boolean;
  car_required: boolean;
  status: TravelRequestStatus;
  policy_violations: string[];
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface TravelRequestListParams {
  search?: string;
  status?: TravelRequestStatus;
  employee_id?: string;
  departure_date_from?: string;
  departure_date_to?: string;
  sort_by?: 'created_at' | 'departure_date' | 'estimated_total' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TravelRequestListResponse {
  items: TravelRequestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ApprovalAction {
  comments?: string | null;
}
export interface RejectionAction {
  reason: string;
  comments?: string | null;
}
export interface ApprovalResponse {
  id: string;
  travel_request_id: string;
  request_number: string;
  employee_name: string;
  destination: string;
  departure_date: string;
  estimated_total: number;
  approval_type: ApprovalType;
  approver_id: string;
  approver_name: string;
  status: ApprovalStatus;
  due_at: string;
  is_overdue: boolean;
  comments: string | null;
  rejection_reason: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApprovalListParams {
  status?: ApprovalStatus;
  approval_type?: ApprovalType;
  approver_id?: string;
  sort_by?: 'created_at' | 'due_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApprovalListResponse {
  items: ApprovalResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EmployeeCreate {
  employee_code: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  department: string;
  job_title?: string | null;
  manager_id?: string | null;
  cost_center?: string | null;
  is_approver?: boolean;
  approver_type?: ApprovalType | null;
}
export interface EmployeeUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  department?: string;
  job_title?: string | null;
  manager_id?: string | null;
  cost_center?: string | null;
  is_approver?: boolean;
  approver_type?: ApprovalType | null;
}
export interface EmployeeResponse {
  id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string | null;
  department: string;
  job_title: string | null;
  manager_id: string | null;
  manager_name: string | null;
  cost_center: string | null;
  is_approver: boolean;
  approver_type: ApprovalType | null;
  violation_count: number;
  created_at: string;
  updated_at: string;
}
export interface EmployeeListParams {
  search?: string;
  department?: string;
  page?: number;
  page_size?: number;
}
export interface EmployeeListResponse {
  items: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ActivityLogResponse {
  id: string;
  travel_request_id: string;
  request_number: string;
  action_type: ActionType;
  performed_by: string;
  performer_name: string;
  description: string;
  previous_status: string | null;
  new_status: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}
export interface ActivityLogListParams {
  travel_request_id?: string;
  action_type?: ActionType;
  performed_by?: string;
  from_date?: string;
  to_date?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ActivityLogListResponse {
  items: ActivityLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}