export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: object | null;
}

export interface StudentResponse {
  id: string;
  email: string;
  full_name: string;
  institution: string;
  student_id: string;
  status: 'pending' | 'verified' | 'approved' | 'rejected';
  email_verified_at: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateStudentInput {
  email: string;
  full_name: string;
  password: string;
  institution: string;
  student_id: string;
}

export interface VerifyEmailInput {
  token: string;
}

export interface ApproveStudentInput {
  admin_notes: string;
}

export interface RejectStudentInput {
  rejection_reason: string;
  admin_notes: string;
}

export interface StudentDetailResponse {
  id: string;
  email: string;
  full_name: string;
  institution: string;
  student_id: string;
  status: 'pending' | 'verified' | 'approved' | 'rejected';
  email_verified_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  audit_logs: AuditLog[];
}

export interface AuditLog {
  id: string;
  action: string;
  timestamp: string;
  admin_id: string | null;
  ip_address: string;
  details?: object | null;
}

export interface StudentsListParams {
  status?: 'pending' | 'verified' | 'approved' | 'rejected';
  institution?: string;
  search?: string;
  sort_by?: 'created_at' | 'full_name' | 'institution';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface StudentsListResponse {
  data: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_registrations: number;
  pending_review: number;
  verified_students: number;
  approved_students: number;
  rejected_students: number;
  recent_registrations: number;
}

export interface Institution {
  name: string;
  code: string;
}

export interface HealthResponse {
  status: string;
}

export interface MessageResponse {
  message: string;
}

export const STATUS_OPTIONS = ['pending', 'verified', 'approved', 'rejected'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'full_name', 'institution'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];