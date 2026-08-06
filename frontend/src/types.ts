export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const VENDOR_STATUS_OPTIONS = ['pending', 'in_progress', 'approved', 'rejected'] as const;
export type VendorStatus = typeof VENDOR_STATUS_OPTIONS[number];

export const BUSINESS_TYPE_OPTIONS = ['corporation', 'llc', 'partnership', 'sole_proprietorship'] as const;
export type BusinessType = typeof BUSINESS_TYPE_OPTIONS[number];

export const DOCUMENT_CATEGORY_OPTIONS = ['tax', 'insurance', 'legal', 'banking', 'certification'] as const;
export type DocumentCategory = typeof DOCUMENT_CATEGORY_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['pending', 'valid', 'expired', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export interface VendorCreateRequest {
  company_name: string;
  tax_id: string;
  business_type: BusinessType;
  primary_contact_name: string;
  primary_contact_email: string;
  address: string;
  category: string;
  dba_name?: string;
  registration_number?: string;
  incorporation_date?: string;
  primary_contact_phone?: string;
  billing_contact_name?: string;
  billing_contact_email?: string;
  bank_name?: string;
  account_number?: string;
  routing_number?: string;
  swift_code?: string;
  commodity_code?: string;
  payment_terms?: string;
  business_references?: string;
}

export interface VendorUpdateRequest {
  company_name?: string;
  dba_name?: string;
  registration_number?: string;
  tax_id?: string;
  incorporation_date?: string;
  business_type?: BusinessType;
  primary_contact_name?: string;
  primary_contact_email?: string;
  primary_contact_phone?: string;
  billing_contact_name?: string;
  billing_contact_email?: string;
  address?: string;
  bank_name?: string;
  account_number?: string;
  routing_number?: string;
  swift_code?: string;
  category?: string;
  commodity_code?: string;
  payment_terms?: string;
  business_references?: string;
}

export interface VendorResponse {
  id: string;
  vendor_number: string;
  company_name: string;
  dba_name: string | null;
  registration_number: string | null;
  tax_id: string;
  incorporation_date: string | null;
  business_type: BusinessType;
  primary_contact_name: string;
  primary_contact_email: string;
  primary_contact_phone: string | null;
  billing_contact_name: string | null;
  billing_contact_email: string | null;
  address: string;
  bank_name: string | null;
  account_number: string | null;
  routing_number: string | null;
  swift_code: string | null;
  category: string;
  commodity_code: string | null;
  payment_terms: string | null;
  business_references: string | null;
  status: VendorStatus;
  compliance_score: number;
  documents_count: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentUpdateRequest {
  document_type?: string;
  expiration_date?: string;
  issuing_authority?: string;
  reference_number?: string;
  notes?: string;
}

export interface DocumentResponse {
  id: string;
  vendor_id: string;
  category: DocumentCategory;
  document_type: string;
  filename: string;
  file_size: number;
  mime_type: string;
  file_hash: string;
  expiration_date: string | null;
  issuing_authority: string | null;
  reference_number: string | null;
  notes: string | null;
  status: DocumentStatus;
  is_expired: boolean;
  days_until_expiry: number | null;
  created_at: string;
  updated_at: string;
}

export interface ComplianceStatusResponse {
  total_vendors: number;
  pending_vendors: number;
  approved_vendors: number;
  rejected_vendors: number;
  total_documents: number;
  pending_documents: number;
  valid_documents: number;
  expired_documents: number;
  expiring_soon: number;
  category_breakdown: {
    tax: number;
    insurance: number;
    legal: number;
    banking: number;
    certification: number;
  };
}

export interface VendorListParams {
  search?: string;
  status?: VendorStatus;
  business_type?: BusinessType;
  category?: string;
  sort_by?: 'company_name' | 'created_at' | 'status';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface VendorListResponse {
  data: VendorResponse[];
  pagination: PaginationResponse;
}

export interface DocumentListParams {
  vendor_id?: string;
  category?: DocumentCategory[];
  document_type?: string;
  status?: DocumentStatus[];
  expiring_soon?: boolean;
  sort_by?: 'filename' | 'created_at' | 'expiration_date';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  data: DocumentResponse[];
  pagination: PaginationResponse;
}

export interface ComplianceStatusParams {
  vendor_id?: string;
  category?: DocumentCategory;
}