export interface RequestCreate {
  title: string;
  description?: string;
  department: string;
  location_address: string;
  location_coordinates?: string;
  camera_count?: number;
  camera_type?: CameraType;
  priority: Priority;
  estimated_cost?: number;
  notes?: string;
}

export interface RequestUpdate {
  title?: string;
  description?: string;
  location_address?: string;
  location_coordinates?: string;
  camera_count?: number;
  camera_type?: CameraType;
  priority?: Priority;
  estimated_cost?: number;
  notes?: string;
}

export interface RequestResponse {
  id: string;
  request_number: string;
  title: string;
  description: string;
  department: string;
  location_address: string;
  location_coordinates: string;
  camera_count: number;
  camera_type: CameraType;
  priority: Priority;
  status: RequestStatus;
  estimated_cost: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface RequestListParams {
  status?: RequestStatus;
  department?: string;
  priority?: Priority[];
  page?: number;
  page_size?: number;
}

export interface RequestListResponse {
  items: RequestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApprovalAction {
  comments: string;
}

export interface ApprovalResponse {
  id: string;
  request_id: string;
  level: number;
  status: ApprovalStatus;
  comments: string;
  approved_by: string;
  created_at: string;
  updated_at: string;
}

export interface ApprovalListParams {
  level?: number;
  page?: number;
}

export interface ApprovalListResponse {
  items: ApprovalResponse[];
  total: number;
}

export interface TechnicianCreate {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  hourly_rate?: number;
}

export interface TechnicianUpdate {
  name?: string;
  email?: string;
  phone?: string;
  skills?: string[];
  hourly_rate?: number;
  status?: TechnicianStatus;
}

export interface TechnicianResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  skills: string[];
  hourly_rate: number;
  status: TechnicianStatus;
  total_assignments: number;
  rating: number;
  created_at: string;
  updated_at: string;
}

export interface TechnicianListParams {
  status?: TechnicianStatus;
  skill?: string;
  page?: number;
}

export interface TechnicianListResponse {
  items: TechnicianResponse[];
  total: number;
}

export interface AssignmentCreate {
  request_id: string;
  technician_id: string;
  scheduled_date: string;
  estimated_hours?: number;
}

export interface AssignmentComplete {
  actual_hours: number;
  completion_notes?: string;
  photo_urls?: string[];
}

export interface AssignmentResponse {
  id: string;
  request_id: string;
  technician_id: string;
  technician_name: string;
  request_title: string;
  scheduled_date: string;
  estimated_hours: number;
  actual_hours: number;
  status: AssignmentStatus;
  completion_notes: string;
  photo_urls: string[];
  created_at: string;
  updated_at: string;
}

export interface AssignmentListParams {
  technician_id?: string;
  status?: AssignmentStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
}

export interface AssignmentListResponse {
  items: AssignmentResponse[];
  total: number;
}

export interface DashboardResponse {
  total_requests: number;
  pending_approvals: number;
  active_assignments: number;
  completion_rate: number;
  avg_approval_time_hours: number;
  monthly_cost: number;
  request_trend: Array<{
    date: string;
    count: number;
  }>;
  status_breakdown: {
    draft: number;
    submitted: number;
    under_review: number;
    approved: number;
    scheduled: number;
    in_progress: number;
    completed: number;
  };
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const CAMERA_TYPE_OPTIONS = ['indoor', 'outdoor', 'ptz', 'dome'] as const;
export type CameraType = typeof CAMERA_TYPE_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const REQUEST_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'scheduled', 'in_progress', 'completed', 'closed'] as const;
export type RequestStatus = typeof REQUEST_STATUS_OPTIONS[number];

export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];

export const TECHNICIAN_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type TechnicianStatus = typeof TECHNICIAN_STATUS_OPTIONS[number];

export const ASSIGNMENT_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed'] as const;
export type AssignmentStatus = typeof ASSIGNMENT_STATUS_OPTIONS[number];