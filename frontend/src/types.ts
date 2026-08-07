export const PR_STATUS_OPTIONS = ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED'] as const;
export type PRStatus = typeof PR_STATUS_OPTIONS[number];
export const REQUEST_TYPE_OPTIONS = ['CAPITAL', 'OPERATIONAL', 'ONE_TIME', 'RECURRING'] as const;
export type RequestType = typeof REQUEST_TYPE_OPTIONS[number];
export const PRIORITY_OPTIONS = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const VENDOR_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'PENDING_REVIEW', 'SUSPENDED'] as const;
export type VendorStatus = typeof VENDOR_STATUS_OPTIONS[number];
export const COMPLIANCE_TIER_OPTIONS = ['TIER_1', 'TIER_2', 'STANDARD'] as const;
export type ComplianceTier = typeof COMPLIANCE_TIER_OPTIONS[number];
export const PO_STATUS_OPTIONS = ['DRAFT', 'APPROVED', 'ISSUED', 'ACKNOWLEDGED', 'DELIVERED', 'CLOSED', 'CANCELLED'] as const;
export type POStatus = typeof PO_STATUS_OPTIONS[number];
export const CONDITION_OPTIONS = ['GOOD', 'DAMAGED', 'PARTIAL'] as const;
export type Condition = typeof CONDITION_OPTIONS[number];
export interface LineItemInput {
  description: string;
  category: string;
  quantity: number;
  unit_cost: number;
}
export interface LineItemResponse {
  id: string;
  description: string;
  category: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
}
export interface PurchaseRequestCreate {
  title: string;
  requester_name: string;
  requester_email: string;
  department: string;
  request_type: RequestType;
  priority: Priority;
  cost_center_id: string;
  business_justification: string;
  needed_by_date?: string;
  line_items: LineItemInput[];
}
export interface PurchaseRequestUpdate {
  title?: string;
  request_type?: RequestType;
  priority?: Priority;
  cost_center_id?: string;
  business_justification?: string;
  needed_by_date?: string;
  line_items?: LineItemInput[];
}
export interface PurchaseRequestResponse {
  id: string;
  pr_number: string;
  title: string;
  requester_name: string;
  requester_email: string;
  department: string;
  request_type: RequestType;
  priority: Priority;
  status: PRStatus;
  cost_center_id: string;
  cost_center_code: string;
  business_justification: string;
  needed_by_date: string | null;
  total_amount: number;
  line_items: LineItemResponse[];
  approval_comments: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface PurchaseRequestListParams {
  search?: string;
  status?: PRStatus;
  request_type?: RequestType;
  priority?: Priority;
  cost_center_id?: string;
  sort_by?: 'created_at' | 'total_amount' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PurchaseRequestListResponse {
  items: PurchaseRequestResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ApprovalAction {
  approver_name: string;
  comments?: string;
}
export interface VendorCreate {
  name: string;
  legal_name: string;
  tax_id?: string;
  contact_email: string;
  contact_phone: string;
  address: string;
  compliance_tier?: ComplianceTier;
  payment_terms?: string;
  notes?: string;
}
export interface VendorUpdate {
  name?: string;
  legal_name?: string;
  tax_id?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  status?: VendorStatus;
  compliance_tier?: ComplianceTier;
  payment_terms?: string;
  notes?: string;
}
export interface VendorResponse {
  id: string;
  vendor_code: string;
  name: string;
  legal_name: string;
  tax_id: string | null;
  contact_email: string;
  contact_phone: string;
  address: string;
  status: VendorStatus;
  compliance_tier: ComplianceTier;
  payment_terms: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface VendorListParams {
  search?: string;
  status?: VendorStatus;
  compliance_tier?: ComplianceTier;
  sort_by?: 'name' | 'created_at';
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
export interface PurchaseOrderCreate {
  purchase_request_id: string;
  vendor_id: string;
  delivery_address?: string;
  delivery_instructions?: string;
  expected_delivery_date?: string;
}
export interface PurchaseOrderUpdate {
  vendor_id?: string;
  delivery_address?: string;
  delivery_instructions?: string;
  expected_delivery_date?: string;
}
export interface PurchaseOrderResponse {
  id: string;
  po_number: string;
  purchase_request_id: string;
  pr_number: string;
  vendor_id: string;
  vendor_name: string;
  status: POStatus;
  total_amount: number;
  delivery_address: string | null;
  delivery_instructions: string | null;
  expected_delivery_date: string | null;
  issued_at: string | null;
  acknowledged_at: string | null;
  delivered_at: string | null;
  line_items: LineItemResponse[];
  created_at: string;
  updated_at: string;
}
export interface PurchaseOrderListParams {
  search?: string;
  status?: POStatus;
  vendor_id?: string;
  sort_by?: 'created_at' | 'po_number' | 'total_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PurchaseOrderListResponse {
  items: PurchaseOrderResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface AcknowledgeInput {
  acknowledged_at?: string;
  notes?: string;
}
export interface GoodsReceiptCreate {
  received_by: string;
  quantity_received: number;
  condition: Condition;
  notes?: string;
}
export interface CostCenterCreate {
  code: string;
  name: string;
  description?: string;
  budget_amount: number;
  budget_owner: string;
}
export interface CostCenterUpdate {
  name?: string;
  description?: string;
  budget_amount?: number;
  budget_owner?: string;
  is_active?: boolean;
}
export interface CostCenterResponse {
  id: string;
  code: string;
  name: string;
  description: string | null;
  budget_amount: number;
  spent_amount: number;
  available_amount: number;
  budget_owner: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CostCenterListParams {
  search?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface CostCenterListResponse {
  items: CostCenterResponse[];
  total: number;
  page: number;
  page_size: number;
}