export const VENDOR_STATUS_OPTIONS = ['DRAFT', 'PENDING_REVIEW', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'BLOCKED'] as const;
export type VendorStatus = typeof VENDOR_STATUS_OPTIONS[number];
export const RISK_TIER_OPTIONS = ['HIGH', 'MEDIUM', 'LOW'] as const;
export type RiskTier = typeof RISK_TIER_OPTIONS[number];
export const BUSINESS_TYPE_OPTIONS = ['CORPORATION', 'LLC', 'PARTNERSHIP', 'SOLE_PROPRIETORSHIP', 'NON_PROFIT'] as const;
export type BusinessType = typeof BUSINESS_TYPE_OPTIONS[number];
export const PAYMENT_TERMS_OPTIONS = ['NET_30', 'NET_45', 'NET_60'] as const;
export type PaymentTerms = typeof PAYMENT_TERMS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['W9_TAX_FORM', 'BUSINESS_LICENSE', 'INSURANCE_CERTIFICATE', 'BANK_VERIFICATION', 'COMPLIANCE_CERTIFICATE', 'OTHER'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const MIME_TYPE_OPTIONS = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export type MimeType = typeof MIME_TYPE_OPTIONS[number];
export const VIRUS_SCAN_STATUS_OPTIONS = ['PENDING', 'CLEAN', 'INFECTED'] as const;
export type VirusScanStatus = typeof VIRUS_SCAN_STATUS_OPTIONS[number];
export const APPROVAL_STATUS_OPTIONS = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];
export const APPROVAL_STAGE_OPTIONS = ['VP_PROCUREMENT', 'COMPLIANCE_OFFICER'] as const;
export type ApprovalStage = typeof APPROVAL_STAGE_OPTIONS[number];
export const DECISION_OPTIONS = ['APPROVED', 'REJECTED'] as const;
export type Decision = typeof DECISION_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['VENDOR', 'DOCUMENT', 'APPROVAL'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const ACTION_OPTIONS = ['CREATE', 'UPDATE', 'DELETE', 'SUBMIT', 'APPROVE', 'REJECT'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export interface VendorResponse {
  id: string;
  vendor_id: string;
  legal_name: string;
  dba_name: string | null;
  tax_id_masked: string;
  business_type: BusinessType;
  business_registration_number: string | null;
  country: string;
  state: string | null;
  city: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  postal_code: string | null;
  primary_contact_name: string;
  primary_contact_email: string;
  primary_contact_phone: string;
  bank_name: string | null;
  bank_account_masked: string | null;
  risk_tier: RiskTier;
  status: VendorStatus;
  payment_terms: PaymentTerms;
  verification_score: number | null;
  document_completion_percent: number;
  created_at: string;
  updated_at: string;
}
export interface VendorCreate {
  legal_name: string;
  dba_name?: string | null;
  tax_id: string;
  business_type: BusinessType;
  business_registration_number?: string | null;
  country: string;
  state?: string | null;
  city?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  postal_code?: string | null;
  primary_contact_name: string;
  primary_contact_email: string;
  primary_contact_phone: string;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_routing_number?: string | null;
  risk_tier?: RiskTier;
  payment_terms?: PaymentTerms;
}
export interface VendorUpdate {
  dba_name?: string | null;
  state?: string | null;
  city?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  postal_code?: string | null;
  primary_contact_name?: string;
  primary_contact_email?: string;
  primary_contact_phone?: string;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_routing_number?: string | null;
  risk_tier?: RiskTier;
  payment_terms?: PaymentTerms;
}
export interface VendorListParams {
  search?: string;
  status?: VendorStatus;
  risk_tier?: RiskTier;
  sort_by?: 'created_at' | 'legal_name' | 'vendor_id' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface VendorListResponse {
  items: VendorResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentResponse {
  id: string;
  vendor_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size: number;
  mime_type: string;
  status: DocumentStatus;
  notes: string | null;
  rejection_reason: string | null;
  virus_scan_status: VirusScanStatus;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  vendor_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size: number;
  mime_type: MimeType;
  notes?: string | null;
}
export interface DocumentUpdate {
  status?: DocumentStatus;
  notes?: string | null;
  rejection_reason?: string | null;
}
export interface DocumentListParams {
  vendor_id?: string;
  document_type?: DocumentType;
  status?: DocumentStatus;
  page?: number;
  page_size?: number;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ApprovalResponse {
  id: string;
  vendor_id: string;
  vendor_name: string;
  approval_stage: ApprovalStage;
  status: ApprovalStatus;
  approver_name: string | null;
  comments: string | null;
  decided_at: string | null;
  due_date: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface ApprovalDecision {
  decision: Decision;
  approver_name: string;
  comments?: string | null;
  electronic_signature?: string;
}
export interface ApprovalListParams {
  vendor_id?: string;
  status?: ApprovalStatus;
  approval_stage?: ApprovalStage;
  page?: number;
  page_size?: number;
}
export interface ApprovalListResponse {
  items: ApprovalResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: Action;
  actor_name: string;
  actor_role: string;
  changes: Record<string, unknown> | null;
  ip_address: string | null;
  integrity_hash: string;
  created_at: string;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  entity_id?: string;
  action?: Action;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RecentActivity {
  action: string;
  entity_name: string;
  actor_name: string;
  timestamp: string;
}
export interface DashboardStats {
  total_vendors: number;
  vendors_pending_review: number;
  vendors_pending_approval: number;
  vendors_approved: number;
  vendors_rejected: number;
  approvals_overdue: number;
  documents_pending_verification: number;
  high_risk_vendors: number;
  recent_activity: RecentActivity[];
}