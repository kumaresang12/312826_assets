export const REQUEST_STATUS_OPTIONS = ['draft', 'submitted', 'pending_approval', 'approved', 'rejected', 'cancelled'] as const;
export type RequestStatus = typeof REQUEST_STATUS_OPTIONS[number];
export const CATEGORY_OPTIONS = ['hardware', 'software', 'services'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];
export const PO_STATUS_OPTIONS = ['draft', 'sent', 'acknowledged', 'partially_received', 'received', 'cancelled'] as const;
export type POStatus = typeof PO_STATUS_OPTIONS[number];
export const VENDOR_STATUS_OPTIONS = ['active', 'inactive', 'pending_approval'] as const;
export type VendorStatus = typeof VENDOR_STATUS_OPTIONS[number];
export interface ProcurementRequestResponse {
  id: string;
  request_number: string;
  title: string;
  description: string | null;
  category: Category;
  priority: Priority;
  status: RequestStatus;
  estimated_amount: number;
  budget_code: string;
  business_justification: string;
  requestor_name: string;
  requestor_email: string;
  department: string;
  vendor_id: string | null;
  vendor_name: string | null;
  needed_by_date: string | null;
  approval_level: string | null;
  created_at: string;
  updated_at: string;
}
export interface ProcurementRequestCreate {
  title: string;
  description?: string;
  category: Category;
  priority?: Priority;
  estimated_amount: number;
  budget_code: string;
  business_justification: string;
  requestor_name: string;
  requestor_email: string;
  department: string;
  vendor_id?: string | null;
  needed_by_date?: string | null;
}
export interface ProcurementRequestUpdate {
  title?: string;
  description?: string;
  category?: Category;
  priority?: Priority;
  estimated_amount?: number;
  budget_code?: string;
  business_justification?: string;
  vendor_id?: string | null;
  needed_by_date?: string | null;
}
export interface ProcurementRequestListParams {
  search?: string;
  status?: RequestStatus;
  category?: Category;
  priority?: Priority;
  sort_by?: 'created_at' | 'estimated_amount' | 'title';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProcurementRequestListResponse {
  items: ProcurementRequestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ApprovalResponse {
  id: string;
  procurement_request_id: string;
  request_number: string;
  request_title: string;
  estimated_amount: number;
  approver_name: string;
  approver_email: string;
  approval_level: string;
  status: ApprovalStatus;
  comments: string | null;
  due_date: string;
  is_overdue: boolean;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApprovalDecision {
  comments: string;
}
export interface ApprovalListParams {
  status?: ApprovalStatus;
  approver_email?: string;
  sort_by?: 'created_at' | 'due_date';
  order?: 'asc' | 'desc';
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
export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  quantity_received: number;
}
export interface LineItemCreate {
  description: string;
  quantity: number;
  unit_price: number;
}
export interface PurchaseOrderResponse {
  id: string;
  po_number: string;
  procurement_request_id: string;
  request_number: string;
  vendor_id: string;
  vendor_name: string;
  status: POStatus;
  total_amount: number;
  shipping_address: string | null;
  notes: string | null;
  expected_delivery_date: string | null;
  actual_delivery_date: string | null;
  sent_at: string | null;
  line_items: LineItem[];
  created_at: string;
  updated_at: string;
}
export interface PurchaseOrderCreate {
  procurement_request_id: string;
  vendor_id: string;
  shipping_address?: string;
  notes?: string;
  expected_delivery_date?: string | null;
  line_items: LineItemCreate[];
}
export interface PurchaseOrderUpdate {
  shipping_address?: string;
  notes?: string;
  expected_delivery_date?: string | null;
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
  total_pages: number;
}
export interface ReceivedItem {
  line_item_id: string;
  quantity_received: number;
}
export interface DeliveryReceipt {
  received_items: ReceivedItem[];
  notes?: string;
}
export interface VendorResponse {
  id: string;
  name: string;
  contact_email: string;
  contact_phone: string | null;
  address: string | null;
  website: string | null;
  payment_terms: string | null;
  notes: string | null;
  status: VendorStatus;
  total_orders: number;
  created_at: string;
  updated_at: string;
}
export interface VendorCreate {
  name: string;
  contact_email: string;
  contact_phone?: string | null;
  address?: string | null;
  website?: string | null;
  payment_terms?: string | null;
  notes?: string | null;
}
export interface VendorUpdate {
  name?: string;
  contact_email?: string;
  contact_phone?: string | null;
  address?: string | null;
  website?: string | null;
  payment_terms?: string | null;
  notes?: string | null;
  status?: VendorStatus;
}
export interface VendorListParams {
  search?: string;
  status?: VendorStatus;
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
  total_pages: number;
}
export interface StatusCount {
  status: string;
  count: number;
}
export interface DashboardStats {
  total_requests: number;
  pending_approvals: number;
  active_purchase_orders: number;
  total_spend_mtd: number;
  requests_by_status: StatusCount[];
  recent_requests: ProcurementRequestResponse[];
  overdue_approvals: ApprovalResponse[];
}