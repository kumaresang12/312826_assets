export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface OrderItem {
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price?: number;
}

export interface OrderRequest {
  customer_id: string;
  items: OrderItem[];
  notes?: string;
}

export interface OrderUpdateRequest {
  items?: OrderItem[];
  notes?: string;
}

export interface OrderResponse {
  id: string;
  order_number: string;
  customer_id: string;
  customer_name: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export const ORDER_STATUS_OPTIONS = ['DRAFT', 'PENDING_PAYMENT', 'PAYMENT_CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export const ORDER_SORT_BY_OPTIONS = ['created_at', 'total_amount', 'order_number'] as const;
export type OrderSortBy = typeof ORDER_SORT_BY_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export interface OrderListParams {
  status?: OrderStatus;
  customer_id?: string;
  start_date?: string;
  end_date?: string;
  sort_by?: OrderSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface OrderListResponse {
  orders: OrderResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CustomerRequest {
  name: string;
  email: string;
  phone?: string;
  address?: string;
}

export interface CustomerUpdateRequest {
  name?: string;
  phone?: string;
  address?: string;
  status?: CustomerStatus;
}

export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  status: CustomerStatus;
  total_orders: number;
  total_spent: number;
  created_at: string;
  updated_at: string;
}

export const CUSTOMER_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'SUSPENDED'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export const CUSTOMER_SORT_BY_OPTIONS = ['name', 'email', 'created_at'] as const;
export type CustomerSortBy = typeof CUSTOMER_SORT_BY_OPTIONS[number];

export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus;
  sort_by?: CustomerSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaymentRequest {
  order_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_details?: object;
}

export interface PaymentResponse {
  id: string;
  transaction_id: string;
  order_id: string;
  order_number: string;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  gateway_response: object;
  processed_at: string;
  created_at: string;
  updated_at: string;
}

export const PAYMENT_METHOD_OPTIONS = ['CREDIT_CARD', 'DEBIT_CARD', 'PAYPAL', 'BANK_TRANSFER'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const PAYMENT_SORT_BY_OPTIONS = ['created_at', 'amount'] as const;
export type PaymentSortBy = typeof PAYMENT_SORT_BY_OPTIONS[number];

export interface PaymentListParams {
  order_id?: string;
  status?: PaymentStatus;
  payment_method?: PaymentMethod[];
  sort_by?: PaymentSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface PaymentListResponse {
  payments: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface RefundRequest {
  amount: number;
  reason?: string;
}

export interface HealthResponse {
  status: string;
}

export interface OrderStatusUpdateRequest {
  status: OrderStatus;
}