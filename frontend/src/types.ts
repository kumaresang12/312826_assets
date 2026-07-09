export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface OrderItem {
  product_id: string;
  quantity: number;
}

export interface OrderItemResponse {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export const ORDER_STATUS_OPTIONS = ['PENDING_PAYMENT', 'PAYMENT_AUTHORIZED', 'CONFIRMED', 'PARTIALLY_SHIPPED', 'SHIPPED', 'COMPLETED', 'PAYMENT_FAILED', 'CANCELLED'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'total_amount', 'status'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface CreateOrderRequest {
  customer_email: string;
  customer_phone: string;
  shipping_address: Address;
  billing_address?: Address;
  items: OrderItem[];
  notes?: string;
}

export interface UpdateOrderRequest {
  status?: 'CANCELLED';
  notes?: string;
}

export interface OrderResponse {
  id: string;
  order_number: string;
  status: OrderStatus;
  customer_email: string;
  customer_phone: string;
  shipping_address: Address;
  billing_address?: Address;
  items: OrderItemResponse[];
  total_amount: number;
  payment_id: string | null;
  tracking_number: string | null;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface OrderListParams {
  status?: OrderStatus;
  customer_email?: string;
  created_after?: string;
  created_before?: string;
  page?: number;
  page_size?: number;
  sort_by?: SortBy;
  order?: Order;
}

export interface OrderListResponse {
  data: OrderResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const EVENT_TYPE_OPTIONS = ['ORDER_CREATED', 'PAYMENT_AUTHORIZED', 'INVENTORY_RESERVED', 'PAYMENT_CAPTURED', 'INVENTORY_ALLOCATED', 'ORDER_CONFIRMED', 'SHIPMENT_DISPATCHED', 'ORDER_DELIVERED', 'PAYMENT_FAILED', 'ORDER_CANCELLED'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];

export const EVENT_STATUS_OPTIONS = ['SUCCESS', 'FAILED', 'PENDING'] as const;
export type EventStatus = typeof EVENT_STATUS_OPTIONS[number];

export interface OrderEventResponse {
  id: string;
  order_id: string;
  event_type: EventType;
  status: EventStatus;
  details?: Record<string, unknown>;
  created_at: string;
}

export interface OrderEventListResponse {
  data: OrderEventResponse[];
}

export interface CreateProductRequest {
  name: string;
  description?: string;
  price: number;
  category: string;
  stock_quantity: number;
  sku?: string;
}

export interface UpdateProductRequest {
  name?: string;
  description?: string;
  price?: number;
  category?: string;
  stock_quantity?: number;
}

export interface ProductResponse {
  id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  stock_quantity: number;
  sku?: string;
  created_at: string;
  updated_at: string;
}

export interface ProductListParams {
  category?: string;
  in_stock?: boolean;
  page?: number;
  page_size?: number;
}

export interface ProductListResponse {
  data: ProductResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const NOTIFICATION_TYPE_OPTIONS = ['EMAIL', 'SMS', 'PUSH'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const NOTIFICATION_STATUS_OPTIONS = ['PENDING', 'SENT', 'DELIVERED', 'FAILED'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];

export interface NotificationResponse {
  id: string;
  order_id: string;
  type: NotificationType;
  recipient: string;
  subject: string;
  message?: string;
  status: NotificationStatus;
  sent_at: string | null;
  delivered_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationListParams {
  order_id?: string;
  type?: NotificationType;
  status?: NotificationStatus;
  page?: number;
  page_size?: number;
}

export interface NotificationListResponse {
  data: NotificationResponse[];
  total: number;
  page: number;
  page_size: number;
}