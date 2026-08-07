export const EMPLOYEE_STATUS_OPTIONS = ['active', 'on_leave', 'terminated'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];
export const COMPLIANCE_FRAMEWORK_OPTIONS = ['SOX', 'HIPAA', 'GDPR', 'ISO_27001', 'OSHA'] as const;
export type ComplianceFramework = typeof COMPLIANCE_FRAMEWORK_OPTIONS[number];
export const ASSIGNMENT_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'overdue'] as const;
export type AssignmentStatus = typeof ASSIGNMENT_STATUS_OPTIONS[number];
export const ESCALATION_STATUS_OPTIONS = ['pending', 'acknowledged', 'resolved'] as const;
export type EscalationStatus = typeof ESCALATION_STATUS_OPTIONS[number];
export const ESCALATION_TIER_OPTIONS = [1, 2, 3] as const;
export type EscalationTier = typeof ESCALATION_TIER_OPTIONS[number];
export interface Employee {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  job_title: string;
  manager_id: string | null;
  hire_date: string;
  status: EmployeeStatus;
  created_at: string;
  updated_at: string;
}
export interface EmployeeCreate {
  employee_number: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  job_title: string;
  manager_id?: string | null;
  hire_date: string;
  status?: EmployeeStatus;
}
export interface EmployeeUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  department?: string;
  job_title?: string;
  manager_id?: string | null;
  status?: EmployeeStatus;
}
export interface EmployeeListParams {
  search?: string;
  department?: string;
  status?: EmployeeStatus;
  page?: number;
  page_size?: number;
}
export interface EmployeeListResponse {
  items: Employee[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TrainingProgram {
  id: string;
  program_code: string;
  name: string;
  description: string;
  compliance_framework: ComplianceFramework;
  duration_minutes: number;
  passing_score: number;
  validity_months: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface TrainingProgramCreate {
  program_code: string;
  name: string;
  description?: string;
  compliance_framework: ComplianceFramework;
  duration_minutes: number;
  passing_score: number;
  validity_months: number;
  is_active?: boolean;
}
export interface TrainingProgramUpdate {
  name?: string;
  description?: string;
  duration_minutes?: number;
  passing_score?: number;
  validity_months?: number;
  is_active?: boolean;
}
export interface TrainingProgramListParams {
  search?: string;
  compliance_framework?: ComplianceFramework;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface TrainingProgramListResponse {
  items: TrainingProgram[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Assignment {
  id: string;
  employee_id: string;
  program_id: string;
  assigned_date: string;
  due_date: string;
  status: AssignmentStatus;
  completion_date: string | null;
  score: number | null;
  time_spent_minutes: number | null;
  days_overdue: number;
  employee_name: string;
  program_name: string;
  compliance_framework: string;
  created_at: string;
  updated_at: string;
}
export interface AssignmentCreate {
  employee_id: string;
  program_id: string;
  assigned_date?: string;
  due_date: string;
}
export interface AssignmentUpdate {
  due_date?: string;
  status?: AssignmentStatus;
}
export interface AssignmentCompletion {
  score: number;
  time_spent_minutes: number;
}
export interface DueDateExtensionRequest {
  new_due_date: string;
  reason: string;
}
export interface AssignmentListParams {
  employee_id?: string;
  program_id?: string;
  status?: AssignmentStatus;
  compliance_framework?: ComplianceFramework;
  due_date_from?: string;
  due_date_to?: string;
  page?: number;
  page_size?: number;
}
export interface AssignmentListResponse {
  items: Assignment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Escalation {
  id: string;
  assignment_id: string;
  tier: EscalationTier;
  status: EscalationStatus;
  escalated_to: string;
  escalation_reason: string;
  sla_deadline: string;
  resolution_notes: string | null;
  resolved_at: string | null;
  employee_name: string;
  program_name: string;
  days_overdue: number;
  created_at: string;
  updated_at: string;
}
export interface EscalationCreate {
  assignment_id: string;
  tier: EscalationTier;
  escalated_to: string;
  escalation_reason: string;
}
export interface EscalationUpdate {
  status?: EscalationStatus;
  escalated_to?: string;
}
export interface EscalationResolution {
  resolution_notes: string;
}
export interface EscalationListParams {
  assignment_id?: string;
  tier?: number;
  status?: EscalationStatus;
  page?: number;
  page_size?: number;
}
export interface EscalationListResponse {
  items: Escalation[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_employees: number;
  total_assignments: number;
  completed_assignments: number;
  overdue_assignments: number;
  in_progress_assignments: number;
  overall_completion_rate: number;
  on_time_completion_rate: number;
  pending_escalations: number;
  assignments_due_this_week: number;
}
export interface ComplianceByFramework {
  framework: ComplianceFramework;
  total_assignments: number;
  completed: number;
  overdue: number;
  compliance_rate: number;
}
export interface ComplianceByFrameworkResponse {
  items: ComplianceByFramework[];
}