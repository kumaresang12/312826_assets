export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export const EMPLOYEE_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'TERMINATED'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];

export const DATA_ACCESS_LEVEL_OPTIONS = ['PUBLIC', 'CONFIDENTIAL', 'RESTRICTED', 'TOP_SECRET'] as const;
export type DataAccessLevel = typeof DATA_ACCESS_LEVEL_OPTIONS[number];

export interface EmployeeRequest {
  email: string;
  first_name: string;
  last_name: string;
  employee_number?: string;
  department: string;
  role: string;
  location?: string;
  manager_id?: string | null;
  hire_date?: string;
  data_access_level: DataAccessLevel;
  status: EmployeeStatus;
}

export interface EmployeeResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  employee_number?: string;
  department: string;
  role: string;
  location?: string;
  manager_id?: string | null;
  hire_date?: string;
  data_access_level: DataAccessLevel;
  status: EmployeeStatus;
  created_at: string;
  updated_at: string;
}

export interface EmployeeListParams {
  department?: string;
  role?: string;
  status?: EmployeeStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface EmployeeListResponse {
  items: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const TRAINING_COURSE_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'DRAFT'] as const;
export type TrainingCourseStatus = typeof TRAINING_COURSE_STATUS_OPTIONS[number];

export interface TrainingCourseRequest {
  name: string;
  description?: string;
  category: string;
  duration_minutes: number;
  lms_course_id?: string;
  lms_url?: string;
  status: TrainingCourseStatus;
}

export interface TrainingCourseResponse {
  id: string;
  name: string;
  description?: string;
  category: string;
  duration_minutes: number;
  lms_course_id?: string;
  lms_url?: string;
  status: TrainingCourseStatus;
  created_at: string;
  updated_at: string;
}

export interface TrainingCourseListParams {
  category?: string;
  status?: TrainingCourseStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TrainingCourseListResponse {
  items: TrainingCourseResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const ASSIGNMENT_STATUS_OPTIONS = ['ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE'] as const;
export type AssignmentStatus = typeof ASSIGNMENT_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export interface AssignmentRequest {
  employee_id: string;
  course_id: string;
  due_date: string;
  assigned_by?: string;
  notes?: string;
  priority: Priority;
}

export interface AssignmentResponse {
  id: string;
  assignment_number: string;
  employee_id: string;
  course_id: string;
  due_date: string;
  assigned_by?: string;
  notes?: string;
  priority: Priority;
  status: AssignmentStatus;
  completed_at?: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface AssignmentListParams {
  employee_id?: string;
  course_id?: string;
  status?: AssignmentStatus[];
  due_date_from?: string;
  due_date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AssignmentListResponse {
  items: AssignmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const RULE_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'DRAFT'] as const;
export type RuleStatus = typeof RULE_STATUS_OPTIONS[number];

export const RECURRENCE_OPTIONS = ['ONCE', 'ANNUAL'] as const;
export type Recurrence = typeof RECURRENCE_OPTIONS[number];

export interface AssignmentRuleRequest {
  name: string;
  description?: string;
  course_id: string;
  conditions: Record<string, unknown>;
  due_date_offset_days: number;
  recurrence: Recurrence;
  priority: number;
  status: RuleStatus;
}

export interface AssignmentRuleResponse {
  id: string;
  name: string;
  description?: string;
  course_id: string;
  conditions: Record<string, unknown>;
  due_date_offset_days: number;
  recurrence: Recurrence;
  priority: number;
  status: RuleStatus;
  created_at: string;
  updated_at: string;
}

export interface AssignmentRuleListParams {
  course_id?: string;
  status?: RuleStatus;
  page?: number;
  page_size?: number;
}

export interface AssignmentRuleListResponse {
  items: AssignmentRuleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const DATE_RANGE_OPTIONS = ['7d', '30d', '90d', '1y'] as const;
export type DateRange = typeof DATE_RANGE_OPTIONS[number];

export interface DashboardOverviewParams {
  department?: string;
  date_range?: DateRange;
}

export interface DashboardOverviewResponse {
  total_employees: number;
  total_assignments: number;
  completed_assignments: number;
  overdue_assignments: number;
  completion_rate: number;
  on_time_completion_rate: number;
  avg_completion_days: number;
  upcoming_due_7_days: number;
  active_courses: number;
  active_rules: number;
}