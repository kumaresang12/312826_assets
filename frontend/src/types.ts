export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface EmployeeRequest {
  first_name: string;
  last_name: string;
  email: string;
  role: EmployeeRole;
  manager_id: string;
  buddy_id: string | null;
  start_date: string;
  status: EmployeeStatus;
}

export interface EmployeeResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: EmployeeRole;
  manager_id: string;
  buddy_id: string | null;
  start_date: string;
  status: EmployeeStatus;
  days_since_start: number;
  created_at: string;
  updated_at: string;
}

export interface TrainingModuleRequest {
  title: string;
  description?: string;
  role: TrainingRole;
  duration_minutes: number;
  content_url: string;
  status: TrainingStatus;
}

export interface TrainingModuleResponse {
  id: string;
  title: string;
  description?: string;
  role: TrainingRole;
  duration_minutes: number;
  content_url: string;
  status: TrainingStatus;
  completion_count: number;
  created_at: string;
  updated_at: string;
}

export interface OnboardingProgressRequest {
  employee_id: string;
  milestone_day: MilestoneDay;
  training_completion_rate?: number;
  role_clarity_score?: number;
  engagement_score?: number;
  time_to_first_task_days?: number;
  manager_feedback?: string;
  buddy_feedback?: string;
  notes?: string;
}

export interface OnboardingProgressResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  milestone_day: MilestoneDay;
  training_completion_rate?: number;
  role_clarity_score?: number;
  engagement_score?: number;
  time_to_first_task_days?: number;
  manager_feedback?: string;
  buddy_feedback?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeesListResponse {
  employees: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TrainingModulesListResponse {
  modules: TrainingModuleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface OnboardingProgressListResponse {
  progress: OnboardingProgressResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EmployeeListParams {
  role?: EmployeeRole;
  status?: EmployeeStatus;
  page?: number;
  page_size?: number;
}

export interface TrainingModuleListParams {
  role?: TrainingRole;
  status?: TrainingStatus;
  page?: number;
  page_size?: number;
}

export interface OnboardingProgressListParams {
  employee_id?: string;
  milestone_day?: MilestoneDay;
  page?: number;
  page_size?: number;
}

export const EMPLOYEE_ROLE_OPTIONS = ['technical', 'operational', 'support'] as const;
export type EmployeeRole = typeof EMPLOYEE_ROLE_OPTIONS[number];

export const EMPLOYEE_STATUS_OPTIONS = ['active', 'completed', 'inactive'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];

export const TRAINING_ROLE_OPTIONS = ['technical', 'operational', 'support'] as const;
export type TrainingRole = typeof TRAINING_ROLE_OPTIONS[number];

export const TRAINING_STATUS_OPTIONS = ['active', 'draft', 'archived'] as const;
export type TrainingStatus = typeof TRAINING_STATUS_OPTIONS[number];

export const MILESTONE_DAY_OPTIONS = [30, 60, 90] as const;
export type MilestoneDay = typeof MILESTONE_DAY_OPTIONS[number];

export type CreateEmployeeRequest = Omit<EmployeeRequest, 'status'>;
export type UpdateEmployeeRequest = EmployeeRequest;
export type CreateTrainingModuleRequest = Omit<TrainingModuleRequest, 'status'>;
export type UpdateTrainingModuleRequest = TrainingModuleRequest;
export type CreateOnboardingProgressRequest = OnboardingProgressRequest;
export type UpdateOnboardingProgressRequest = OnboardingProgressRequest;