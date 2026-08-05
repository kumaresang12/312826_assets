export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface InventoryItemRequest {
  sku_code: string;
  description: string;
  classification: 'A' | 'B' | 'C';
  on_hand_qty?: number;
  min_stock_level: number;
  max_stock_level: number;
  reorder_point: number;
  cost_per_unit: number;
  supplier_code: string;
  lead_time_days?: number;
}

export interface InventoryItemResponse {
  id: string;
  sku_code: string;
  description: string;
  classification: 'A' | 'B' | 'C';
  on_hand_qty: number;
  min_stock_level: number;
  max_stock_level: number;
  reorder_point: number;
  cost_per_unit: number;
  supplier_code: string;
  lead_time_days: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock' | 'reorder_needed';
  created_at: string;
  updated_at: string;
}

export interface InventoryListParams {
  sku_code?: string;
  status?: 'in_stock' | 'low_stock' | 'out_of_stock' | 'reorder_needed';
  classification?: 'A' | 'B' | 'C';
  sort_by?: 'sku_code' | 'on_hand_qty' | 'reorder_point' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface InventoryListResponse {
  items: InventoryItemResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PurchaseRequestRequest {
  inventory_item_id: string;
  requested_qty: number;
  cost_center: string;
  justification?: string;
  priority?: 'critical' | 'high' | 'normal' | 'low';
}

export interface PurchaseRequestResponse {
  id: string;
  request_number: string;
  inventory_item_id: string;
  sku_code: string;
  description: string;
  requested_qty: number;
  cost_center: string;
  justification: string | null;
  priority: 'critical' | 'high' | 'normal' | 'low';
  status: 'pending' | 'approved' | 'rejected' | 'released';
  total_amount: number;
  approver_id: string | null;
  approved_at: string | null;
  approval_comments: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface PurchaseRequestListParams {
  status?: 'pending' | 'approved' | 'rejected' | 'released';
  priority?: 'critical' | 'high' | 'normal' | 'low';
  approver_id?: string;
  sort_by?: 'created_at' | 'total_amount' | 'priority' | 'due_date';
  order?: 'asc' | 'desc';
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

export interface WarehouseReceiptRequest {
  purchase_request_id: string;
  expected_date: string;
  received_qty?: number | null;
  variance_notes?: string | null;
  inspection_notes?: string | null;
}

export interface WarehouseReceiptResponse {
  id: string;
  receipt_number: string;
  purchase_request_id: string;
  request_number: string;
  sku_code: string;
  expected_qty: number;
  expected_date: string;
  received_qty: number | null;
  received_date: string | null;
  variance_notes: string | null;
  inspection_notes: string | null;
  status: 'pending' | 'received' | 'inspected' | 'posted';
  created_at: string;
  updated_at: string;
}

export interface WarehouseReceiptListParams {
  status?: 'pending' | 'received' | 'inspected' | 'posted';
  purchase_request_id?: string;
  sort_by?: 'created_at' | 'expected_date' | 'received_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface WarehouseReceiptListResponse {
  items: WarehouseReceiptResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  low_stock_items: number;
  pending_approvals: number;
  pending_receipts: number;
  critical_alerts: number;
  total_purchase_value: number;
  avg_approval_time_hours: number;
}

export const CLASSIFICATION_OPTIONS = ['A', 'B', 'C'] as const;
export type Classification = typeof CLASSIFICATION_OPTIONS[number];

export const STATUS_OPTIONS = ['in_stock', 'low_stock', 'out_of_stock', 'reorder_needed'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['critical', 'high', 'normal', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const REQUEST_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'released'] as const;
export type RequestStatus = typeof REQUEST_STATUS_OPTIONS[number];

export const RECEIPT_STATUS_OPTIONS = ['pending', 'received', 'inspected', 'posted'] as const;
export type ReceiptStatus = typeof RECEIPT_STATUS_OPTIONS[number];

export interface CreateInventoryItemInput extends InventoryItemRequest {}

export interface UpdateInventoryItemInput extends InventoryItemRequest {}

export interface CreatePurchaseRequestInput extends PurchaseRequestRequest {}

export interface UpdatePurchaseRequestInput extends PurchaseRequestRequest {}

export interface CreateWarehouseReceiptInput extends WarehouseReceiptRequest {}

export interface UpdateWarehouseReceiptInput extends WarehouseReceiptRequest {}