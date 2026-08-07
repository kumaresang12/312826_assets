export const INVOICE_STATUS_OPTIONS = ['pending_validation', 'pending_approval', 'approved', 'rejected', 'paid', 'archived'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['unverified', 'verified', 'failed'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export interface InvoiceResponse {
  id: string;
  invoice_number: string;
  supplier_id: string;
  supplier_name: string;
  amount: number;
  currency: string;
  due_date: string;
  description: string;
  status: InvoiceStatus;
  rejection_reason: string | null;
  approval_notes: string | null;
  required_approval_level: string | null;
  created_at: string;
  updated_at: string;
}
export interface InvoiceCreateRequest {
  invoice_number: string;
  supplier_id: string;
  amount: number;
  currency: string;
  due_date: string;
  description: string;
}
export interface InvoiceUpdateRequest {
  invoice_number?: string;
  amount?: number;
  currency?: string;
  due_date?: string;
  description?: string;
}
export interface InvoiceListParams {
  search?: string;
  status?: InvoiceStatus;
  supplier_id?: string;
  min_amount?: number;
  max_amount?: number;
  sort_by?: 'created_at' | 'amount' | 'due_date' | 'invoice_number';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InvoiceListResponse {
  items: InvoiceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SupplierResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  bank_account_number: string;
  bank_routing_number: string;
  bank_name: string | null;
  verification_status: VerificationStatus;
  verification_date: string | null;
  created_at: string;
  updated_at: string;
}
export interface SupplierCreateRequest {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  bank_account_number: string;
  bank_routing_number: string;
  bank_name?: string;
}
export interface SupplierUpdateRequest {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  bank_account_number?: string;
  bank_routing_number?: string;
  bank_name?: string;
}
export interface SupplierListParams {
  search?: string;
  verification_status?: VerificationStatus;
  sort_by?: 'created_at' | 'name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SupplierListResponse {
  items: SupplierResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PaymentResponse {
  id: string;
  invoice_id: string;
  invoice_number: string;
  supplier_name?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  virtual_card_last_four: string;
  transaction_reference: string;
  settlement_confirmation: string | null;
  settled_at: string | null;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface PaymentListParams {
  search?: string;
  status?: PaymentStatus;
  invoice_id?: string;
  sort_by?: 'created_at' | 'amount' | 'settled_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ApprovalRuleResponse {
  id: string;
  name: string;
  min_amount: number;
  max_amount: number | null;
  approval_level: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ApprovalRuleCreateRequest {
  name: string;
  min_amount: number;
  max_amount?: number | null;
  approval_level: string;
  is_active?: boolean;
}
export interface ApprovalRuleUpdateRequest {
  name?: string;
  min_amount?: number;
  max_amount?: number | null;
  approval_level?: string;
  is_active?: boolean;
}
export interface ApprovalRuleListParams {
  page?: number;
  page_size?: number;
}
export interface ApprovalRuleListResponse {
  items: ApprovalRuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}