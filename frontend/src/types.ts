export const STATUS_OPTIONS = ['draft', 'pending_validation', 'pending_approval', 'approved', 'rejected', 'cancelled'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const COMPLIANCE_STATUS_OPTIONS = ['compliant', 'non_compliant', 'requires_exception'] as const;
export type ComplianceStatus = typeof COMPLIANCE_STATUS_OPTIONS[number];
export const PURPOSE_CATEGORY_OPTIONS = ['client_meeting', 'conference', 'training', 'site_visit', 'other'] as const;
export type PurposeCategory = typeof PURPOSE_CATEGORY_OPTIONS[number];
export const HOTEL_TIER_OPTIONS = ['budget', 'standard', 'premium'] as const;
export type HotelTier = typeof HOTEL_TIER_OPTIONS[number];
export const ROOM_TYPE_OPTIONS = ['single', 'double', 'suite'] as const;
export type RoomType = typeof ROOM_TYPE_OPTIONS[number];
export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];
export const APPROVAL_TYPE_OPTIONS = ['manager', 'finance', 'department_head', 'vp', 'exception'] as const;
export type ApprovalType = typeof APPROVAL_TYPE_OPTIONS[number];
export const FLIGHT_CLASS_OPTIONS = ['economy', 'business', 'first'] as const;
export type FlightClass = typeof FLIGHT_CLASS_OPTIONS[number];
export const BUDGET_STATUS_OPTIONS = ['green', 'amber', 'red'] as const;
export type BudgetStatus = typeof BUDGET_STATUS_OPTIONS[number];
export interface TravelRequestResponse {
  id: string;
  request_id: string;
  employee_id: string;
  employee_name: string;
  department: string;
  travel_grade: number;
  purpose_category: PurposeCategory;
  purpose_description: string;
  business_justification: string;
  cost_center: string;
  departure_date: string | null;
  return_date: string | null;
  business_days: number | null;
  hotel_tier: HotelTier | null;
  location_preference: string | null;
  room_type: RoomType | null;
  special_requests: string | null;
  status: Status;
  compliance_status: ComplianceStatus | null;
  estimated_total_cost: number | null;
  destination_count: number;
  created_at: string;
  updated_at: string;
}
export interface TravelRequestCreate {
  employee_id: string;
  purpose_category: PurposeCategory;
  purpose_description: string;
  business_justification: string;
  cost_center: string;
  hotel_tier?: HotelTier | null;
  location_preference?: string | null;
  room_type?: RoomType | null;
  special_requests?: string | null;
}
export interface TravelRequestUpdate {
  purpose_category?: PurposeCategory;
  purpose_description?: string;
  business_justification?: string;
  cost_center?: string;
  hotel_tier?: HotelTier | null;
  location_preference?: string | null;
  room_type?: RoomType | null;
  special_requests?: string | null;
}
export interface TravelRequestListParams {
  status?: Status;
  compliance_status?: ComplianceStatus;
  purpose_category?: PurposeCategory;
  employee_id?: string;
  department?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'departure_date' | 'estimated_total_cost' | 'request_id';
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
export interface DestinationResponse {
  id: string;
  travel_request_id: string;
  city: string;
  country: string;
  arrival_date: string;
  departure_date: string;
  sequence_order: number;
  is_international: boolean;
  nights: number;
  created_at: string;
  updated_at: string;
}
export interface DestinationCreate {
  city: string;
  country: string;
  arrival_date: string;
  departure_date: string;
  sequence_order: number;
  is_international?: boolean;
}
export interface DestinationUpdate {
  city?: string;
  country?: string;
  arrival_date?: string;
  departure_date?: string;
  sequence_order?: number;
  is_international?: boolean;
}
export interface ExpenseEstimateResponse {
  travel_request_id: string;
  airfare_estimate: number;
  accommodation_estimate: number;
  ground_transport_estimate: number;
  meals_per_diem_estimate: number;
  incidentals_estimate: number;
  total_estimate: number;
  airfare_percentage: number;
  accommodation_percentage: number;
  ground_transport_percentage: number;
  meals_percentage: number;
  incidentals_percentage: number;
  budget_remaining: number;
  budget_utilization_percent: number;
  budget_status: BudgetStatus;
}
export interface ApprovalResponse {
  id: string;
  travel_request_id: string;
  request_id: string;
  requester_name: string;
  department: string;
  purpose_category: PurposeCategory;
  estimated_cost: number | null;
  approval_type: ApprovalType;
  approver_id: string | null;
  approver_name: string | null;
  status: ApprovalStatus;
  comments: string | null;
  decided_at: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApprovalDecision {
  approver_id: string;
  comments?: string | null;
}
export interface ApprovalListParams {
  status?: ApprovalStatus;
  approval_type?: ApprovalType;
  approver_id?: string;
  sort_by?: 'created_at' | 'due_date';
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
export interface EmployeeResponse {
  id: string;
  employee_code: string;
  full_name: string;
  email: string;
  department: string;
  manager_id: string | null;
  manager_name: string | null;
  travel_grade: number;
  cost_center: string;
  flight_class_entitlement: FlightClass;
  hotel_tier_entitlement: HotelTier;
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
export interface DashboardStats {
  total_requests: number;
  pending_requests: number;
  approved_requests: number;
  rejected_requests: number;
  pending_approvals: number;
  total_estimated_cost: number;
  compliant_percentage: number;
  avg_processing_days: number;
}