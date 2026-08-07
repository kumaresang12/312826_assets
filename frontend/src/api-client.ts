import type {
  EmployeeResponse,
  EmployeeListResponse,
  EmployeeListParams,
  ExpenseClaimCreate,
  ExpenseClaimUpdate,
  ExpenseClaimResponse,
  ExpenseClaimListResponse,
  ExpenseClaimListParams,
  ExpenseClaimDetailResponse,
  ExpenseClaimLineCreate,
  ExpenseClaimLineUpdate,
  ExpenseClaimLineResponse,
  ExpenseClaimLineListResponse,
  ExpenseClaimLineListParams,
  ApprovalResponse,
  ApprovalListResponse,
  ApprovalListParams,
  ApprovalDetailResponse,
  ApprovalDecision,
  ExpenseCategoryCreate,
  ExpenseCategoryUpdate,
  ExpenseCategoryResponse,
  ExpenseCategoryListResponse,
  ExpenseCategoryListParams,
  DashboardSummary,
  MyClaimsSummary
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_employee(id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_expense_claims(params: ExpenseClaimListParams = {}): Promise<ExpenseClaimListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/expense-claims?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_expense_claim(data: ExpenseClaimCreate): Promise<ExpenseClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/expense-claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_expense_claim(id: string): Promise<ExpenseClaimDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/expense-claims/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_expense_claim(id: string, data: ExpenseClaimUpdate): Promise<ExpenseClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/expense-claims/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_expense_claim(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/expense-claims/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_expense_claim(id: string): Promise<ExpenseClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/expense-claims/${id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_expense_claim_lines(params: ExpenseClaimLineListParams): Promise<ExpenseClaimLineListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/expense-claim-lines?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_expense_claim_line(data: ExpenseClaimLineCreate): Promise<ExpenseClaimLineResponse> {
  const res = await fetch(`${BASE}/api/v1/expense-claim-lines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_expense_claim_line(id: string): Promise<ExpenseClaimLineResponse> {
  const res = await fetch(`${BASE}/api/v1/expense-claim-lines/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_expense_claim_line(id: string, data: ExpenseClaimLineUpdate): Promise<ExpenseClaimLineResponse> {
  const res = await fetch(`${BASE}/api/v1/expense-claim-lines/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_expense_claim_line(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/expense-claim-lines/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_approvals(params: ApprovalListParams = {}): Promise<ApprovalListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/approvals?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_approval(id: string): Promise<ApprovalDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_claim(id: string, data: ApprovalDecision): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_claim(id: string, data: ApprovalDecision): Promise<ApprovalResponse> {
  const res = await fetch(`${BASE}/api/v1/approvals/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_expense_categories(params: ExpenseCategoryListParams = {}): Promise<ExpenseCategoryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/expense-categories?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_expense_category(data: ExpenseCategoryCreate): Promise<ExpenseCategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/expense-categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_expense_category(id: string): Promise<ExpenseCategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/expense-categories/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_expense_category(id: string, data: ExpenseCategoryUpdate): Promise<ExpenseCategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/expense-categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_expense_category(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/expense-categories/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_my_claims_summary(employee_id: string): Promise<MyClaimsSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/my-claims?employee_id=${employee_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}