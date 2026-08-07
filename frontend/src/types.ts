export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'documents_pending', 'under_review', 'approved', 'conditionally_approved', 'denied', 'committee_review'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const LOAN_PURPOSE_OPTIONS = ['purchase', 'refinance', 'cash_out_refinance'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];
export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'retired', 'unemployed'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];
export const DECISION_OPTIONS = ['approved', 'conditionally_approved', 'denied', 'escalate_to_committee'] as const;
export type Decision = typeof DECISION_OPTIONS[number];
export const DECISION_TYPE_OPTIONS = ['auto_approved', 'conditional', 'manual_underwriting', 'committee_required'] as const;
export type DecisionType = typeof DECISION_TYPE_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['bank_statement', 'pay_stub', 'tax_return', 'id_document', 'property_appraisal', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['pending', 'processing', 'validated', 'failed', 'requires_review'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['document_validation', 'credit_review', 'dti_calculation', 'compliance_check', 'committee_review'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const ASSIGNED_ROLE_OPTIONS = ['operations', 'underwriter', 'risk_reviewer', 'compliance', 'committee'] as const;
export type AssignedRole = typeof ASSIGNED_ROLE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'escalated'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  application_number: string;
  applicant_first_name: string;
  applicant_last_name: string;
  applicant_email: string;
  applicant_phone: string;
  loan_amount: number;
  property_value: number;
  property_address: string;
  loan_purpose: LoanPurpose;
  monthly_income: number | null;
  monthly_debt: number | null;
  dti_ratio: number | null;
  ltv_ratio: number | null;
  credit_score: number | null;
  employment_status: EmploymentStatus | null;
  status: ApplicationStatus;
  decision_type: DecisionType | null;
  assigned_to: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  applicant_first_name: string;
  applicant_last_name: string;
  applicant_email: string;
  applicant_phone: string;
  applicant_ssn_last_four?: string;
  loan_amount: number;
  property_value: number;
  property_address: string;
  loan_purpose: LoanPurpose;
  monthly_income?: number;
  monthly_debt?: number;
  employment_status?: EmploymentStatus;
}
export interface ApplicationUpdate {
  applicant_phone?: string;
  loan_amount?: number;
  property_value?: number;
  property_address?: string;
  monthly_income?: number;
  monthly_debt?: number;
  credit_score?: number;
  assigned_to?: string | null;
  notes?: string;
}
export interface ApplicationListParams {
  status?: string;
  applicant_name?: string;
  assigned_to?: string;
  min_loan_amount?: number;
  max_loan_amount?: number;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DecisionCreate {
  decision: Decision;
  reason: string;
  conditions?: string | null;
}
export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes: number | null;
  validation_status: ValidationStatus;
  ocr_confidence_score: number | null;
  extracted_data: Record<string, unknown> | null;
  validation_notes: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes?: number;
  notes?: string;
}
export interface DocumentUpdate {
  validation_status?: ValidationStatus;
  ocr_confidence_score?: number;
  extracted_data?: Record<string, unknown> | null;
  validation_notes?: string;
}
export interface DocumentListParams {
  application_id?: string;
  document_type?: string;
  validation_status?: string;
  page?: number;
  page_size?: number;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TaskResponse {
  id: string;
  application_id: string;
  task_type: TaskType;
  assigned_role: AssignedRole;
  assigned_to: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  due_date: string | null;
  outcome: string | null;
  notes: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  application_id: string;
  task_type: TaskType;
  assigned_role: AssignedRole;
  assigned_to?: string | null;
  title: string;
  description?: string;
  priority?: Priority;
  due_date?: string | null;
}
export interface TaskUpdate {
  assigned_to?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  due_date?: string | null;
  notes?: string;
}
export interface TaskCompletion {
  outcome: string;
  notes?: string;
}
export interface TaskListParams {
  application_id?: string;
  assigned_role?: string;
  assigned_to?: string;
  status?: string;
  task_type?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_applications: number;
  pending_review: number;
  approved_this_month: number;
  denied_this_month: number;
  documents_pending_validation: number;
  tasks_overdue: number;
  average_dti_ratio: number | null;
  total_loan_value_pending: number;
}