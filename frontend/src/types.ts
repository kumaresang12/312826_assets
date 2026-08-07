export const TENANT_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'SUSPENDED'] as const;
export type TenantStatus = typeof TENANT_STATUS_OPTIONS[number];
export const INVOICE_STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'APPROVED', 'ISSUED', 'PARTIALLY_PAID', 'PAID', 'CANCELLED'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['BANK_TRANSFER', 'CHECK', 'CASH', 'CREDIT_CARD'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const RECONCILIATION_STATUS_OPTIONS = ['RECEIVED', 'MATCHING', 'MATCHED', 'RECONCILED', 'UNMATCHED', 'EXCEPTION'] as const;
export type ReconciliationStatus = typeof RECONCILIATION_STATUS_OPTIONS[number];
export interface TenantResponse {
  id: string;
  tenant_code: string;
  legal_name: string;
  tax_id: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  base_rent_monthly: number;
  revenue_share_percentage: number;
  status: TenantStatus;
  outstanding_balance: number;
  created_at: string;
  updated_at: string;
}
export interface TenantCreate {
  tenant_code: string;
  legal_name: string;
  email: string;
  tax_id?: string | null;
  phone?: string | null;
  address?: string | null;
  base_rent_monthly?: number;
  revenue_share_percentage?: number;
  status?: TenantStatus;
}
export interface TenantUpdate {
  legal_name?: string;
  tax_id?: string | null;
  email?: string;
  phone?: string | null;
  address?: string | null;
  base_rent_monthly?: number;
  revenue_share_percentage?: number;
  status?: TenantStatus;
}
export interface TenantListParams {
  search?: string;
  status?: TenantStatus;
  sort_by?: 'legal_name' | 'tenant_code' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TenantListResponse {
  items: TenantResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface InvoiceResponse {
  id: string;
  invoice_number: string;
  tenant_id: string;
  tenant_name: string;
  billing_period_start: string;
  billing_period_end: string;
  base_rent_amount: number;
  revenue_share_amount: number;
  adjustments: number;
  total_amount: number;
  paid_amount: number;
  outstanding_amount: number;
  status: InvoiceStatus;
  submitted_by: string | null;
  approved_by: string | null;
  approval_notes: string | null;
  rejection_reason: string | null;
  notes: string | null;
  due_date: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface InvoiceCreate {
  tenant_id: string;
  billing_period_start: string;
  billing_period_end: string;
  base_rent_amount?: number;
  revenue_share_amount?: number;
  adjustments?: number;
  notes?: string | null;
}
export interface InvoiceUpdate {
  base_rent_amount?: number;
  revenue_share_amount?: number;
  adjustments?: number;
  notes?: string | null;
}
export interface InvoiceApproval {
  approved_by: string;
  approval_notes?: string | null;
}
export interface InvoiceRejection {
  rejected_by: string;
  rejection_reason: string;
}
export interface InvoiceListParams {
  tenant_id?: string;
  status?: InvoiceStatus;
  billing_period_from?: string;
  billing_period_to?: string;
  search?: string;
  sort_by?: 'invoice_number' | 'billing_period' | 'total_amount' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InvoiceListResponse {
  items: InvoiceResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface PaymentResponse {
  id: string;
  payment_reference: string;
  tenant_id: string;
  tenant_name: string;
  payment_date: string;
  payment_amount: number;
  payment_method: PaymentMethod;
  bank_reference: string | null;
  reconciliation_status: ReconciliationStatus;
  matched_amount: number;
  unmatched_amount: number;
  matched_invoice_id: string | null;
  matched_invoice_number: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface PaymentCreate {
  payment_reference: string;
  tenant_id: string;
  payment_date: string;
  payment_amount: number;
  payment_method?: PaymentMethod;
  bank_reference?: string | null;
  notes?: string | null;
}
export interface PaymentUpdate {
  payment_reference?: string;
  payment_date?: string;
  payment_amount?: number;
  payment_method?: PaymentMethod;
  bank_reference?: string | null;
  notes?: string | null;
}
export interface ReconciliationRequest {
  invoice_id: string;
  allocated_amount: number;
  notes?: string | null;
}
export interface PaymentListParams {
  tenant_id?: string;
  reconciliation_status?: ReconciliationStatus;
  payment_date_from?: string;
  payment_date_to?: string;
  search?: string;
  sort_by?: 'payment_date' | 'payment_amount' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardSummary {
  total_tenants: number;
  active_tenants: number;
  total_invoices_this_month: number;
  total_invoiced_amount: number;
  total_collected_amount: number;
  total_outstanding_amount: number;
  pending_approvals_count: number;
  unreconciled_payments_count: number;
  overdue_invoices_count: number;
}