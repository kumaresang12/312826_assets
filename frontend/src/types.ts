export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface TravelRequestCreate {
  traveler_email: string;
  traveler_name: string;
  purpose: string;
  departure_date: string;
  return_date: string;
  origin: string;
  destination: string;
  department: string;
  cost_center: string;
  flight_class?: FlightClass;
  hotel_rating?: number;
  estimated_cost?: number;
  notes?: string;
}

export interface TravelRequestUpdate {
  purpose?: string;
  departure_date?: string;
  return_date?: string;
  origin?: string;
  destination?: string;
  flight_class?: FlightClass;
  hotel_rating?: number;
  estimated_cost?: number;
  notes?: string;
}

export interface TravelRequestResponse {
  id: string;
  request_number: string;
  traveler_email: string;
  traveler_name: string;
  purpose: string;
  departure_date: string;
  return_date: string;
  origin: string;
  destination: string;
  department: string;
  cost_center: string;
  status: TravelRequestStatus;
  flight_class: FlightClass;
  hotel_rating: number;
  estimated_cost: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ApprovalResponse {
  id: string;
  travel_request_id: string;
  approver_email: string;
  approver_name: string;
  status: ApprovalStatus;
  priority: Priority;
  due_date: string;
  comments?: string;
  approved_at: string | null;
  travel_request: TravelRequestResponse;
  created_at: string;
  updated_at: string;
}

export interface BookingResponse {
  id: string;
  booking_number: string;
  travel_request_id: string;
  booking_type: BookingType;
  status: BookingStatus;
  provider: string;
  confirmation_code: string;
  total_cost: number;
  booking_details: Record<string, unknown>;
  cancelled_reason: string | null;
  travel_request: TravelRequestResponse;
  created_at: string;
  updated_at: string;
}

export interface TravelRequestListParams {
  status?: TravelRequestStatus;
  traveler_email?: string;
  department?: string;
  destination?: string;
  sort_by?: 'created_at' | 'departure_date' | 'total_estimate';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TravelRequestListResponse {
  items: TravelRequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ApprovalListParams {
  approver_email?: string;
  status?: ApprovalStatus;
  priority?: Priority[];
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
}

export interface BookingListParams {
  travel_request_id?: string;
  traveler_email?: string;
  booking_type?: BookingType[];
  status?: BookingStatus;
  sort_by?: 'created_at' | 'departure_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface BookingListResponse {
  items: BookingResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  pending_requests: number;
  pending_approvals: number;
  active_bookings: number;
  total_spend: number;
  compliance_rate: number;
  recent_activity?: ActivityItem[];
}

export interface ActivityItem {
  type: 'request_submitted' | 'approval_completed' | 'booking_confirmed';
  message: string;
  timestamp: string;
}

export const TRAVEL_REQUEST_STATUS_OPTIONS = ['draft', 'pending', 'approved', 'rejected', 'booked'] as const;
export type TravelRequestStatus = typeof TRAVEL_REQUEST_STATUS_OPTIONS[number];

export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const FLIGHT_CLASS_OPTIONS = ['economy', 'business', 'first'] as const;
export type FlightClass = typeof FLIGHT_CLASS_OPTIONS[number];

export const BOOKING_TYPE_OPTIONS = ['flight', 'hotel', 'car'] as const;
export type BookingType = typeof BOOKING_TYPE_OPTIONS[number];

export const BOOKING_STATUS_OPTIONS = ['pending', 'confirmed', 'cancelled'] as const;
export type BookingStatus = typeof BOOKING_STATUS_OPTIONS[number];