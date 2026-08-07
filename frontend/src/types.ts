export const EXPENSE_CLAIM_STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'VALIDATING', 'POLICY_REVIEW', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'PROCESSING', 'PAID'] as const;
export type ExpenseClaimStatus = typeof EXPENSE_CLAIM_STATUS_OPTIONS[number];
export const COMPLIANCE_STATUS_OPTIONS = ['PENDING', 'COMPLIANT', 'EXCEPTION', 'NON_COMPLIANT'] as const;
export type ComplianceStatus = typeof COMPLIANCE_STATUS_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['PENDING', 'VALID', 'INVALID', 'REQUIRES_REVIEW'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export const APPROVAL_STATUS_OPTIONS = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];
export interface EmployeeResponse {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  manager_id: string | null;
  manager_name: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface EmployeeListResponse {
  items: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface EmployeeListParams {
  search?: string;
  department?: string;
  page?: number;
  page_size?: number;
}
export interface ExpenseClaimCreate {
  employee_id: string;
  description: string;
  expense_date: string;
  business_purpose?: string | null;
  project_code?: string | null;
}
export interface ExpenseClaimUpdate {
  description?: string;
  expense_date?: string;
  business_purpose?: string | null;
  project_code?: string | null;
}
export interface ExpenseClaimResponse {
  id: string;
  claim_number: string;
  employee_id: string;
  employee_name: string;
  description: string;
  expense_date: string;
  business_purpose: string | null;
  project_code: string | null;
  total_amount: number;
  currency: string;
  status: ExpenseClaimStatus;
  compliance_status: ComplianceStatus | null;
  line_count: number;
  submitted_at: string | null;
  approved_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExpenseClaimListResponse {
  items: ExpenseClaimResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ExpenseClaimListParams {
  search?: string;
  status?: ExpenseClaimStatus;
  employee_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'total_amount' | 'claim_number';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApprovalHistoryItem {
  approver_name: string;
  approval_level: number;
  status: ApprovalStatus;
  decision_date: string | null;
  comments: string | null;
}
export interface ExpenseClaimLineResponse {
  id: string;
  expense_claim_id: string;
  category_id: string;
  category_name: string;
  description: string;
  amount: number;
  expense_date: string;
  merchant_name: string | null;
  receipt_url: string | null;
  vat_amount: number | null;
  validation_status: ValidationStatus;
  validation_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExpenseClaimDetailResponse {
  id: string;
  claim_number: string;
  employee_id: string;
  employee_name: string;
  employee_email: string;
  employee_department: string;
  description: string;
  expense_date: string;
  business_purpose: string | null;
  project_code: string | null;
  total_amount: number;
  currency: string;
  status: ExpenseClaimStatus;
  compliance_status: ComplianceStatus | null;
  compliance_notes: string | null;
  line_items: ExpenseClaimLineResponse[];
  approval_history: ApprovalHistoryItem[];
  submitted_at: string | null;
  approved_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExpenseClaimLineCreate {
  expense_claim_id: string;
  category_id: string;
  description: string;
  amount: number;
  expense_date: string;
  merchant_name?: string | null;
  receipt_url?: string | null;
  vat_amount?: number | null;
}
export interface ExpenseClaimLineUpdate {
  category_id?: string;
  description?: string;
  amount?: number;
  expense_date?: string;
  merchant_name?: string | null;
  receipt_url?: string | null;
  vat_amount?: number | null;
}
export interface ExpenseClaimLineListResponse {
  items: ExpenseClaimLineResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ExpenseClaimLineListParams {
  expense_claim_id: string;
  page?: number;
  page_size?: number;
}
export interface ApprovalResponse {
  id: string;
  expense_claim_id: string;
  claim_number: string;
  claimant_name: string;
  claim_description: string;
  total_amount: number;
  currency: string;
  approver_id: string;
  approver_name: string;
  approval_level: number;
  status: ApprovalStatus;
  decision_date: string | null;
  comments: string | null;
  due_date: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface ApprovalListResponse {
  items: ApprovalResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ApprovalListParams {
  status?: ApprovalStatus;
  approver_id?: string;
  sort_by?: 'created_at' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApprovalDetailResponse {
  id: string;
  expense_claim_id: string;
  claim_number: string;
  claimant_name: string;
  claimant_department: string;
  claim_description: string;
  business_purpose: string | null;
  total_amount: number;
  currency: string;
  expense_date: string;
  line_items: ExpenseClaimLineResponse[];
  compliance_status: ComplianceStatus;
  compliance_notes: string | null;
  approver_id: string;
  approver_name: string;
  approval_level: number;
  status: ApprovalStatus;
  decision_date: string | null;
  comments: string | null;
  due_date: string;
  is_overdue: boolean;
  previous_approvals: ApprovalHistoryItem[];
  created_at: string;
  updated_at: string;
}
export interface ApprovalDecision {
  comments: string;
}
export interface ExpenseCategoryCreate {
  name: string;
  code: string;
  description?: string | null;
  daily_limit?: number | null;
  per_item_limit?: number | null;
  requires_receipt?: boolean;
  is_active?: boolean;
}
export interface ExpenseCategoryUpdate {
  name?: string;
  description?: string | null;
  daily_limit?: number | null;
  per_item_limit?: number | null;
  requires_receipt?: boolean;
  is_active?: boolean;
}
export interface ExpenseCategoryResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  daily_limit: number | null;
  per_item_limit: number | null;
  requires_receipt: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ExpenseCategoryListResponse {
  items: ExpenseCategoryResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ExpenseCategoryListParams {
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface ClaimsByStatus {
  status: string;
  count: number;
}
export interface DashboardSummary {
  total_claims: number;
  pending_approval_count: number;
  pending_approval_amount: number;
  approved_this_month: number;
  approved_amount_this_month: number;
  rejected_this_month: number;
  processing_count: number;
  paid_this_month: number;
  paid_amount_this_month: number;
  claims_by_status: ClaimsByStatus[];
  recent_claims: ExpenseClaimResponse[];
}
export interface MyClaimsSummary {
  draft_count: number;
  submitted_count: number;
  pending_approval_count: number;
  approved_count: number;
  rejected_count: number;
  paid_count: number;
  total_pending_amount: number;
  total_paid_this_year: number;
  recent_claims: ExpenseClaimResponse[];
}