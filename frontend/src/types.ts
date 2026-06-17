export const TASK_STATUS_OPTIONS = ['NEW', 'IN_PROGRESS', 'PENDING_REVIEW', 'COMPLETED', 'ON_HOLD', 'CANCELLED', 'OVERDUE'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_STATUS_UPDATE_OPTIONS = ['NEW', 'IN_PROGRESS', 'PENDING_REVIEW', 'COMPLETED', 'ON_HOLD', 'CANCELLED'] as const;
export type TaskStatusUpdate = typeof TASK_STATUS_UPDATE_OPTIONS[number];
export const PRIORITY_OPTIONS = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['NEW_PRESCRIPTION', 'RENEWAL_REQUEST', 'DOSAGE_ADJUSTMENT', 'DISCONTINUATION', 'PRIOR_AUTHORIZATION', 'MEDICATION_REVIEW'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const ROUTE_OPTIONS = ['ORAL', 'IV', 'IM', 'SC', 'TOPICAL', 'INHALATION', 'RECTAL', 'OTHER'] as const;
export type Route = typeof ROUTE_OPTIONS[number];
export const REVIEW_STATUS_OPTIONS = ['PENDING', 'APPROVED', 'FLAGGED', 'ADJUSTED'] as const;
export type ReviewStatus = typeof REVIEW_STATUS_OPTIONS[number];
export const REVIEW_ACTION_OPTIONS = ['APPROVE', 'FLAG_DISCONTINUE', 'ADJUST_DOSE', 'REQUEST_INFO', 'ESCALATE'] as const;
export type ReviewAction = typeof REVIEW_ACTION_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['PHYSICIAN', 'NURSE', 'CARE_COORDINATOR', 'PHARMACIST', 'ADMIN'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  task_type: TaskType;
  status: TaskStatus;
  priority: Priority;
  patient_id: string;
  patient_name: string;
  patient_mrn: string;
  medication_id: string | null;
  medication_name: string | null;
  assigned_user_id: string | null;
  assigned_user_name: string | null;
  due_date: string;
  is_overdue: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreateRequest {
  title: string;
  description?: string;
  task_type: TaskType;
  priority?: Priority;
  patient_id: string;
  medication_id?: string | null;
  assigned_user_id?: string | null;
  due_date: string;
  notes?: string | null;
}

export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  priority?: Priority;
  due_date?: string;
  notes?: string | null;
}

export interface TaskAssignRequest {
  assigned_user_id: string;
  reason?: string | null;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatusUpdate;
  reason?: string | null;
}

export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: Priority;
  task_type?: TaskType;
  assigned_user_id?: string;
  due_date_from?: string;
  due_date_to?: string;
  my_tasks?: boolean;
  overdue_only?: boolean;
  urgent_only?: boolean;
  sort_by?: 'due_date' | 'priority' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PatientResponse {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  date_of_birth: string;
  mrn: string;
  phone: string | null;
  email: string | null;
  allergies: string | null;
  active_conditions: string | null;
  active_medication_count: number;
  created_at: string;
  updated_at: string;
}

export interface PatientCreateRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  mrn: string;
  phone?: string | null;
  email?: string | null;
  allergies?: string | null;
  active_conditions?: string | null;
}

export interface PatientUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  email?: string | null;
  allergies?: string | null;
  active_conditions?: string | null;
}

export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PatientListParams {
  search?: string;
  page?: number;
  page_size?: number;
}

export interface MedicationResponse {
  id: string;
  patient_id: string;
  drug_name: string;
  dosage: string;
  frequency: string;
  route: Route;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  indication: string | null;
  prescriber_name: string | null;
  pharmacy_notes: string | null;
  review_status: ReviewStatus;
  last_reviewed_at: string | null;
  last_reviewed_by: string | null;
  has_interaction_alert: boolean;
  created_at: string;
  updated_at: string;
}

export interface MedicationCreateRequest {
  drug_name: string;
  dosage: string;
  frequency: string;
  route: Route;
  start_date: string;
  end_date?: string | null;
  indication?: string | null;
  prescriber_name?: string | null;
  pharmacy_notes?: string | null;
}

export interface MedicationUpdateRequest {
  dosage?: string;
  frequency?: string;
  route?: Route;
  end_date?: string | null;
  indication?: string | null;
  pharmacy_notes?: string | null;
}

export interface MedicationReviewRequest {
  action: ReviewAction;
  justification: string;
  new_dosage?: string | null;
  new_frequency?: string | null;
}

export interface MedicationListResponse {
  items: MedicationResponse[];
}

export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_available: boolean;
  current_task_count: number;
  created_at: string;
}

export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface UserListParams {
  role?: UserRole;
  available_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface WorkloadSummaryResponse {
  user_id: string;
  total_tasks: number;
  new_tasks: number;
  in_progress_tasks: number;
  overdue_tasks: number;
  completed_today: number;
  avg_completion_time_hours: number | null;
}

export interface DashboardStatsResponse {
  total_tasks: number;
  new_tasks: number;
  in_progress_tasks: number;
  pending_review_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  critical_priority_tasks: number;
  high_priority_tasks: number;
  tasks_due_today: number;
  tasks_due_this_week: number;
}