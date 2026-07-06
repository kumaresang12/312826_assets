export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const TRANSACTION_TYPE_OPTIONS = ['sale', 'purchase', 'credit_note', 'debit_note'] as const;
export type TransactionType = typeof TRANSACTION_TYPE_OPTIONS[number];

export const GST_RATE_OPTIONS = [0, 5, 12, 18, 28] as const;
export type GstRate = typeof GST_RATE_OPTIONS[number];

export interface TransactionRequest {
  invoice_number: string;
  transaction_date: string;
  customer_id: string;
  transaction_type: TransactionType;
  amount: number;
  gst_rate: GstRate;
  hsn_code: string;
  description?: string;
  place_of_supply?: string;
}

export interface TransactionResponse {
  id: string;
  invoice_number: string;
  transaction_date: string;
  customer_id: string;
  customer_name: string;
  transaction_type: TransactionType;
  amount: number;
  gst_rate: GstRate;
  gst_amount: number;
  total_amount: number;
  hsn_code: string;
  description?: string;
  place_of_supply?: string;
  is_interstate: boolean;
  created_at: string;
  updated_at: string;
}

export interface TransactionListParams {
  search?: string;
  type?: TransactionType;
  gst_rate?: GstRate[];
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface TransactionListResponse {
  data: TransactionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const RETURN_TYPE_OPTIONS = ['GSTR1', 'GSTR3B', 'GSTR9'] as const;
export type ReturnType = typeof RETURN_TYPE_OPTIONS[number];

export const RETURN_STATUS_OPTIONS = ['draft', 'filed', 'overdue'] as const;
export type ReturnStatus = typeof RETURN_STATUS_OPTIONS[number];

export interface GstReturnRequest {
  return_type: ReturnType;
  filing_period: string;
}

export interface GstReturnResponse {
  id: string;
  return_type: ReturnType;
  filing_period: string;
  status: ReturnStatus;
  due_date: string;
  filed_date: string | null;
  total_transactions: number;
  total_tax_amount: number;
  is_overdue: boolean;
  days_until_due: number;
  created_at: string;
  updated_at: string;
}

export interface GstReturnListParams {
  return_type?: ReturnType;
  status?: ReturnStatus;
  period_from?: string;
  period_to?: string;
  page?: number;
  page_size?: number;
}

export interface GstReturnListResponse {
  data: GstReturnResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const CUSTOMER_TYPE_OPTIONS = ['b2b', 'b2c'] as const;
export type CustomerType = typeof CUSTOMER_TYPE_OPTIONS[number];

export interface CustomerRequest {
  name: string;
  customer_type: CustomerType;
  gstin?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state: string;
  pincode?: string;
}

export interface CustomerResponse {
  id: string;
  name: string;
  customer_type: CustomerType;
  gstin?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state: string;
  pincode?: string;
  total_transactions: number;
  total_amount: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerListParams {
  search?: string;
  customer_type?: CustomerType;
  state?: string;
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  data: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ComplianceDashboardResponse {
  compliance_score: number;
  pending_returns: number;
  overdue_returns: number;
  total_tax_liability: number;
  upcoming_deadlines: {
    return_type: string;
    due_date: string;
    days_remaining: number;
    status: 'safe' | 'warning' | 'critical';
  }[];
}

export interface AnalyticsDashboardResponse {
  total_revenue: number;
  total_tax_collected: number;
  monthly_trends: {
    month: string;
    revenue: number;
    tax_amount: number;
    transaction_count: number;
  }[];
  gst_rate_breakdown: {
    gst_rate: number;
    amount: number;
    percentage: number;
  }[];
  top_customers: {
    customer_name: string;
    total_amount: number;
    transaction_count: number;
  }[];
}