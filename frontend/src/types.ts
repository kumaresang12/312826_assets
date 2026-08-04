export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const STATUS_OPTIONS = ['draft', 'submitted', 'approved', 'rejected', 'reimbursed'] as const;
export type ExpenseStatus = typeof STATUS_OPTIONS[number];

export const CATEGORY_OPTIONS = ['travel', 'meals', 'lodging', 'office_supplies', 'client_entertainment', 'other'] as const;
export type ExpenseCategory = typeof CATEGORY_OPTIONS[number];

export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const SORT_BY_OPTIONS = ['expense_date', 'amount', 'created_at', 'status'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface ExpenseCreateRequest {
  description: string;
  amount: number;
  expense_date: string;
  category: ExpenseCategory;
  merchant?: string;
  project_id?: string;
  notes?: string;
}

export interface ExpenseUpdateRequest {
  description?: string;
  amount?: number;
  expense_date?: string;
  category?: ExpenseCategory;
  merchant?: string;
  project_id?: string;
  notes?: string;
}

export interface ExpenseResponse {
  id: string;
  expense_number: string;
  description: string;
  amount: number;
  expense_date: string;
  category: ExpenseCategory;
  merchant: string;
  status: ExpenseStatus;
  project_id: string;
  project_name: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ApprovalResponse {
  id: string;
  expense_id: string;
  expense: ExpenseResponse;
  approver_id: string;
  approver_name: string;
  status: ApprovalStatus;
  comment: string;
  approved_at: string | null;
  created_at: string;
}

export interface ProjectResponse {
  id: string;
  name: string;
  code: string;
  status: ProjectStatus;
  budget: number | null;
  spent: number;
  created_at: string;
}

export interface DashboardResponse {
  total_expenses: number;
  pending_amount: number;
  approved_amount: number;
  reimbursed_amount: number;
  draft_count: number;
  pending_approval_count: number;
  recent_expenses: ExpenseResponse[];
  category_breakdown: Array<{
    category: string;
    amount: number;
    count: number;
  }>;
}

export interface ReportResponse {
  expenses: ExpenseResponse[];
  total_amount: number;
  total_count: number;
  category_totals: Array<{
    category: string;
    amount: number;
    count: number;
  }>;
  status_totals: Array<{
    status: string;
    amount: number;
    count: number;
  }>;
}

export interface ExpenseListParams {
  status?: ExpenseStatus;
  category?: ExpenseCategory;
  project_id?: string;
  date_from?: string;
  date_to?: string;
  amount_min?: number;
  amount_max?: number;
  search?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface ExpenseListResponse {
  expenses: ExpenseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApprovalListParams {
  page?: number;
  page_size?: number;
}

export interface ApprovalListResponse {
  approvals: ApprovalResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PersonalReportParams {
  start_date?: string;
  end_date?: string;
  category?: ExpenseCategory;
}

export interface ApprovalActionRequest {
  comment?: string;
}

export interface RejectActionRequest {
  reason: string;
}