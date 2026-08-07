export const VENDOR_STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'] as const;
export type VendorStatus = typeof VENDOR_STATUS_OPTIONS[number];
export const RISK_TIER_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type RiskTier = typeof RISK_TIER_OPTIONS[number];
export const BUSINESS_TYPE_OPTIONS = ['SOLE_PROPRIETOR', 'LLC', 'CORPORATION', 'PARTNERSHIP', 'NON_PROFIT'] as const;
export type BusinessType = typeof BUSINESS_TYPE_OPTIONS[number];
export const PAYMENT_TERMS_OPTIONS = ['NET_30', 'NET_45', 'NET_60'] as const;
export type PaymentTerms = typeof PAYMENT_TERMS_OPTIONS[number];
export const DOCUMENT_CATEGORY_OPTIONS = ['TAX', 'BANK', 'INSURANCE', 'CERTIFICATION', 'CONTRACT', 'OTHER'] as const;
export type DocumentCategory = typeof DOCUMENT_CATEGORY_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['PENDING', 'VALIDATED', 'REJECTED', 'EXPIRED'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const APPROVAL_STATUS_OPTIONS = ['PENDING', 'APPROVED', 'REJECTED', 'ESCALATED'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];
export const APPROVAL_DECISION_OPTIONS = ['APPROVED', 'REJECTED', 'ESCALATED'] as const;
export type ApprovalDecisionType = typeof APPROVAL_DECISION_OPTIONS[number];
export interface VendorResponse {
  id: string;
  vendor_id: string;
  company_name: string;
  tax_id: string;
  address_line_1: string;
  address_line_2: string | null;
  city: string;
  state: string;
  zip_code: string;
  country: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  business_type: BusinessType;
  industry: string;
  bank_name: string | null;
  payment_terms: PaymentTerms;
  status: VendorStatus;
  risk_score: number | null;
  risk_tier: RiskTier | null;
  created_at: string;
  updated_at: string;
}
export interface VendorCreate {
  company_name: string;
  tax_id: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  business_type: BusinessType;
  address_line_1?: string;
  address_line_2?: string | null;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  industry?: string;
  bank_name?: string | null;
  bank_routing_number?: string | null;
  bank_account_number?: string | null;
  payment_terms?: PaymentTerms;
}
export interface VendorUpdate {
  company_name?: string;
  address_line_1?: string;
  address_line_2?: string | null;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  industry?: string;
  bank_name?: string | null;
  bank_routing_number?: string | null;
  bank_account_number?: string | null;
  payment_terms?: PaymentTerms;
}
export interface VendorListParams {
  search?: string;
  status?: VendorStatus;
  risk_tier?: RiskTier;
  sort_by?: 'company_name' | 'created_at' | 'risk_score';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface VendorListResponse {
  items: VendorResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DocumentResponse {
  id: string;
  vendor_id: string;
  category: DocumentCategory;
  document_type: string;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
  expiry_date: string | null;
  status: DocumentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  vendor_id: string;
  category: DocumentCategory;
  document_type: string;
  file_name: string;
  file_url: string;
  file_size_bytes?: number;
  expiry_date?: string | null;
  notes?: string | null;
}
export interface DocumentUpdate {
  document_type?: string;
  expiry_date?: string | null;
  status?: DocumentStatus;
  notes?: string | null;
}
export interface DocumentListParams {
  vendor_id?: string;
  category?: DocumentCategory;
  status?: DocumentStatus;
  page?: number;
  page_size?: number;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ApprovalResponse {
  id: string;
  vendor_id: string;
  vendor_name: string;
  status: ApprovalStatus;
  risk_score: number;
  risk_tier: RiskTier;
  assigned_to: string | null;
  due_date: string;
  decision_comments: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApprovalDecision {
  decision: ApprovalDecisionType;
  comments: string;
}
export interface ApprovalListParams {
  status?: ApprovalStatus;
  assigned_to?: string;
  risk_tier?: RiskTier;
  sort_by?: 'created_at' | 'due_date' | 'risk_score';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApprovalListResponse {
  items: ApprovalResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_vendors: number;
  vendors_pending_review: number;
  vendors_approved: number;
  vendors_rejected: number;
  documents_pending: number;
  documents_expiring_soon: number;
  approvals_pending: number;
  avg_approval_time_hours: number;
}