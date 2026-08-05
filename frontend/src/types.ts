export const EMPLOYMENT_STATUS_OPTIONS = ['active', 'inactive', 'terminated'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];

export const COMPLETION_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'overdue'] as const;
export type CompletionStatus = typeof COMPLETION_STATUS_OPTIONS[number];

export const ESCALATION_STATUS_OPTIONS = ['pending', 'acknowledged', 'resolved'] as const;
export type EscalationStatus = typeof ESCALATION_STATUS_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface EmployeeRequest {
  employee_id: string;
  email: string;
  first_name: string;
  last_name: string;
  manager_email: string | null;
  department: string;
  job_role: string;
  employment_status: EmploymentStatus;
  start_date: string;
  end_date: string | null;
}

export interface EmployeeResponse {
  id: string;
  employee_id: string;
  email: string;
  first_name: string;
  last_name: string;
  manager_email: string | null;
  department: string;
  job_role: string;
  employment_status: EmploymentStatus;
  start_date: string;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface CourseRequest {
  course_code: string;
  name: string;
  description: string | null;
  due_days_offset: number;
  is_mandatory: boolean;
}

export interface CourseResponse {
  id: string;
  course_code: string;
  name: string;
  description: string | null;
  due_days_offset: number;
  is_mandatory: boolean;
  created_at: string;
  updated_at: string;
}

export interface EnrollmentRequest {
  employee_id: string;
  course_id: string;
  assigned_date: string;
  due_date: string;
}

export interface EnrollmentUpdateRequest {
  completion_status?: CompletionStatus;
  completion_date?: string | null;
  score?: number | null;
}

export interface EnrollmentResponse {
  id: string;
  employee_id: string;
  course_id: string;
  assigned_date: string;
  due_date: string;
  completion_status: CompletionStatus;
  completion_date: string | null;
  score: number | null;
  is_overdue: boolean;
  days_overdue: number | null;
  employee_name: string;
  course_name: string;
  course_code: string;
  created_at: string;
  updated_at: string;
}

export interface EscalationResponse {
  id: string;
  enrollment_id: string;
  escalation_level: number;
  manager_email: string;
  escalated_date: string;
  status: EscalationStatus;
  notes: string | null;
  employee_name: string;
  course_name: string;
  course_code: string;
  days_overdue: number;
  created_at: string;
  updated_at: string;
}

export interface DashboardMetrics {
  overall_completion_rate: number;
  total_enrollments: number;
  completed_enrollments: number;
  overdue_enrollments: number;
  at_risk_employees: number;
  by_course: Array<{
    course_code: string;
    course_name: string;
    completion_rate: number;
    total: number;
    completed: number;
    overdue: number;
  }>;
  by_department: Array<{
    department: string;
    completion_rate: number;
    total: number;
    completed: number;
    overdue: number;
  }>;
}

export interface EmployeeListParams {
  search?: string;
  department?: string;
  employment_status?: EmploymentStatus;
  page?: number;
  page_size?: number;
}

export interface EmployeeListResponse {
  employees: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CourseListParams {
  search?: string;
  page?: number;
  page_size?: number;
}

export interface CourseListResponse {
  courses: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EnrollmentListParams {
  employee_id?: string;
  course_id?: string;
  completion_status?: CompletionStatus;
  page?: number;
  page_size?: number;
}

export interface EnrollmentListResponse {
  enrollments: EnrollmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EscalationListParams {
  escalation_level?: number;
  manager_email?: string;
  status?: EscalationStatus;
  page?: number;
  page_size?: number;
}

export interface EscalationListResponse {
  escalations: EscalationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface BatchEnrollResponse {
  successful: number;
  failed: number;
  errors: Array<{
    index: number;
    error: string;
  }>;
}

export interface DashboardParams {
  department?: string;
  course_id?: string;
}

export interface HealthResponse {
  status: string;
}