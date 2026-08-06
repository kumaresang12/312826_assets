export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const PURCHASE_REQUEST_STATUS_OPTIONS = ['draft', 'submitted', 'approved', 'rejected', 'cancelled'] as const;
export type PurchaseRequestStatus = typeof PURCHASE_REQUEST_STATUS_OPTIONS[number];

export const CATEGORY_OPTIONS = ['IT Equipment', 'Professional Services', 'Facilities', 'Compliance', 'Other'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const JUSTIFICATION_TYPE_OPTIONS = ['Replacement', 'New Capability', 'Compliance/Regulatory', 'Cost Optimization', 'Strategic Initiative'] as const;
export type JustificationType = typeof JUSTIFICATION_TYPE_OPTIONS[number];

export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'escalated'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];

export const APPROVAL_TIER_OPTIONS = ['tier1', 'tier2', 'tier3', 'tier4', 'tier5'] as const;
export type ApprovalTier = typeof APPROVAL_TIER_OPTIONS[number];

export const PURCHASE_ORDER_STATUS_OPTIONS = ['draft', 'sent', 'acknowledged', 'delivered', 'cancelled'] as const;
export type PurchaseOrderStatus = typeof PURCHASE_ORDER_STATUS_OPTIONS[number];

export const VENDOR_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type VendorStatus = typeof VENDOR_STATUS_OPTIONS[number];

export interface PurchaseRequestCreate {
  requester_id: string;
  title: string;
  description: string;
  category: Category;
  justification_type: JustificationType;
  justification_text?: string;
  total_amount: number;
  currency?: string;
  delivery_date: string;
  vendor_id?: string | null;
}

export interface PurchaseRequestUpdate {
  title?: string;
  description?: string;
  category?: Category;
  justification_type?: JustificationType;
  justification_text?: string;
  total_amount?: number;
  delivery_date?: string;
  vendor_id?: string | null;
}

export interface PurchaseRequestResponse {
  id: string;
  pr_number: string;
  requester_id: string;
  title: string;
  description: string;
  category: Category;
  justification_type: JustificationType;
  justification_text: string;
  total_amount: number;
  currency: string;
  delivery_date: string;
  vendor_id: string | null;
  status: PurchaseRequestStatus;
  created_at: string;
  updated_at: string;
}

export interface PurchaseRequestListParams {
  status?: PurchaseRequestStatus;
  requester_id?: string;
  category?: Category;
  min_amount?: number;
  max_amount?: number;
  page?: number;
  page_size?: number;
}

export interface PurchaseRequestListResponse {
  items: PurchaseRequestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApprovalDecision {
  comments: string;
}

export interface ApprovalResponse {
  id: string;
  purchase_request_id: string;
  approver_id: string;
  approval_tier: ApprovalTier;
  status: ApprovalStatus;
  comments: string;
  decision_date: string | null;
  escalation_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApprovalListParams {
  status?: ApprovalStatus;
  approver_id?: string;
  approval_tier?: ApprovalTier;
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

export interface PurchaseOrderCreate {
  purchase_request_id: string;
  vendor_id: string;
  payment_terms?: string;
  shipping_address?: string;
  special_instructions?: string;
}

export interface PurchaseOrderUpdate {
  payment_terms?: string;
  shipping_address?: string;
  special_instructions?: string;
  status?: PurchaseOrderStatus;
}

export interface PurchaseOrderResponse {
  id: string;
  po_number: string;
  purchase_request_id: string;
  vendor_id: string;
  total_amount: number;
  currency: string;
  payment_terms: string;
  shipping_address: string;
  special_instructions: string;
  status: PurchaseOrderStatus;
  sent_date: string | null;
  acknowledgment_date: string | null;
  delivery_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface PurchaseOrderListParams {
  status?: PurchaseOrderStatus;
  vendor_id?: string;
  po_number?: string;
  page?: number;
  page_size?: number;
}

export interface PurchaseOrderListResponse {
  items: PurchaseOrderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface VendorCreate {
  name: string;
  contact_email: string;
  contact_phone?: string;
  address: string;
  tax_id?: string;
  preferred_categories?: Category[];
  payment_terms?: string;
  status?: VendorStatus;
}

export interface VendorUpdate {
  name?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  tax_id?: string;
  preferred_categories?: Category[];
  payment_terms?: string;
  status?: VendorStatus;
}

export interface VendorResponse {
  id: string;
  vendor_code: string;
  name: string;
  contact_email: string;
  contact_phone: string;
  address: string;
  tax_id: string;
  preferred_categories: Category[];
  payment_terms: string;
  status: VendorStatus;
  performance_score: number;
  total_orders: number;
  created_at: string;
  updated_at: string;
}

export interface VendorListParams {
  status?: VendorStatus;
  category?: Category[];
  search?: string;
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

export interface HealthResponse {
  status: string;
}