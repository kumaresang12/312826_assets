export const CLAIM_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'processing', 'reimbursed', 'rejected'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];
export const CATEGORY_OPTIONS = ['meals', 'travel', 'mileage', 'lodging', 'supplies', 'other'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const POLICY_CATEGORY_OPTIONS = ['meals', 'travel', 'mileage', 'lodging', 'supplies', 'other', 'all'] as const;
export type PolicyCategory = typeof POLICY_CATEGORY_OPTIONS[number];
export const RULE_TYPE_OPTIONS = ['amount_threshold', 'receipt_required', 'age_limit', 'justification_required'] as const;
export type RuleType = typeof RULE_TYPE_OPTIONS[number];
export const ACTION_OPTIONS = ['require_approval', 'auto_reject', 'require_justification', 'flag_warning'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['direct_deposit', 'check', 'payroll'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export interface ClaimResponse {
  id: string;
  claim_number: string;
  employee_id: string;
  employee_name: string;
  project_id: string | null;
  project_code: string | null;
  project_name: string | null;
  amount: number;
  category: Category;
  description: string;
  expense_date: string;
  receipt_url: string | null;
  mileage_miles: number | null;
  justification: string | null;
  status: ClaimStatus;
  policy_violations: string[];
  approver_id: string | null;
  approver_name: string | null;
  approval_comments: string | null;
  rejection_reason: string | null;
  payment_method: string | null;
  payment_reference: string | null;
  reimbursed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ClaimCreate {
  employee_id: string;
  project_id?: string | null;
  amount: number;
  category: Category;
  description?: string;
  expense_date: string;
  receipt_url?: string | null;
  mileage_miles?: number | null;
  justification?: string | null;
}
export interface ClaimUpdate {
  project_id?: string | null;
  amount?: number;
  category?: Category;
  description?: string;
  expense_date?: string;
  receipt_url?: string | null;
  mileage_miles?: number | null;
  justification?: string | null;
}
export interface ClaimListParams {
  status?: ClaimStatus;
  employee_id?: string;
  project_code?: string;
  category?: Category;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'amount' | 'expense_date' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ClaimListResponse {
  items: ClaimResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditEntryResponse {
  id: string;
  claim_id: string;
  action: string;
  old_status: string | null;
  new_status: string | null;
  performed_by_id: string;
  performed_by_name: string;
  details: string | null;
  created_at: string;
}
export interface AuditTrailResponse {
  items: AuditEntryResponse[];
}
export interface ProjectResponse {
  id: string;
  code: string;
  name: string;
  client_name: string | null;
  primary_approver_id: string;
  primary_approver_name: string;
  backup_approver_id: string | null;
  backup_approver_name: string | null;
  budget: number | null;
  total_expenses: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  code: string;
  name: string;
  client_name?: string | null;
  primary_approver_id: string;
  backup_approver_id?: string | null;
  budget?: number | null;
  is_active?: boolean;
}
export interface ProjectUpdate {
  name?: string;
  client_name?: string | null;
  primary_approver_id?: string;
  backup_approver_id?: string | null;
  budget?: number | null;
  is_active?: boolean;
}
export interface ProjectListParams {
  search?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PolicyRuleResponse {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: PolicyCategory;
  rule_type: RuleType;
  threshold_value: number;
  action: Action;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface PolicyRuleCreate {
  code: string;
  name: string;
  description?: string | null;
  category: PolicyCategory;
  rule_type: RuleType;
  threshold_value: number;
  action: Action;
  priority?: number;
  is_active?: boolean;
}
export interface PolicyRuleUpdate {
  name?: string;
  description?: string | null;
  category?: PolicyCategory;
  rule_type?: RuleType;
  threshold_value?: number;
  action?: Action;
  priority?: number;
  is_active?: boolean;
}
export interface PolicyRuleListParams {
  category?: PolicyCategory;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface PolicyRuleListResponse {
  items: PolicyRuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EmployeeResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  department: string;
  manager_id: string | null;
  manager_name: string | null;
  is_approver: boolean;
  is_finance: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface EmployeeCreate {
  email: string;
  first_name: string;
  last_name: string;
  department: string;
  manager_id?: string | null;
  is_approver?: boolean;
  is_finance?: boolean;
  is_active?: boolean;
}
export interface EmployeeUpdate {
  email?: string;
  first_name?: string;
  last_name?: string;
  department?: string;
  manager_id?: string | null;
  is_approver?: boolean;
  is_finance?: boolean;
  is_active?: boolean;
}
export interface EmployeeListParams {
  search?: string;
  department?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface EmployeeListResponse {
  items: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}