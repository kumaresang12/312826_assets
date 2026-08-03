export const PRODUCT_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK'] as const;
export type ProductStatus = typeof PRODUCT_STATUS_OPTIONS[number];
export const ORDER_STATUS_OPTIONS = ['CART_ACTIVE', 'CHECKOUT_INITIATED', 'ORDER_CONFIRMED', 'READY_FOR_FULFILLMENT', 'SYNCED_TO_ERP', 'FULFILLMENT_IN_PROGRESS', 'SHIPPED', 'CANCELLED'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];
export const RESERVATION_STATUS_OPTIONS = ['SOFT', 'HARD', 'RELEASED', 'EXPIRED'] as const;
export type ReservationStatus = typeof RESERVATION_STATUS_OPTIONS[number];
export const RESERVATION_TYPE_OPTIONS = ['SOFT', 'HARD'] as const;
export type ReservationType = typeof RESERVATION_TYPE_OPTIONS[number];
export interface ProductResponse {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category: string | null;
  price: number;
  status: ProductStatus;
  available_quantity: number;
  created_at: string;
  updated_at: string;
}
export interface ProductCreate {
  sku: string;
  name: string;
  description?: string;
  category?: string;
  price: number;
  status?: ProductStatus;
}
export interface ProductUpdate {
  name?: string;
  description?: string;
  category?: string;
  price?: number;
  status?: ProductStatus;
}
export interface ProductListParams {
  search?: string;
  category?: string;
  status?: ProductStatus;
  min_price?: number;
  max_price?: number;
  sort_by?: 'name' | 'price' | 'created_at' | 'available_quantity';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProductListResponse {
  items: ProductResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Address {
  street: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}
export interface OrderResponse {
  id: string;
  order_number: string;
  customer_email: string;
  customer_name: string | null;
  status: OrderStatus;
  subtotal: number;
  tax_total: number;
  shipping_total: number;
  discount_total: number;
  grand_total: number;
  shipping_address: Address;
  billing_address: Address | null;
  items_count: number;
  order_date: string;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface OrderItemCreate {
  product_id: string;
  quantity: number;
}
export interface OrderCreate {
  customer_email: string;
  customer_name?: string;
  shipping_address: Address;
  billing_address?: Address;
  items?: OrderItemCreate[];
}
export interface OrderUpdate {
  status?: OrderStatus;
  shipping_address?: Partial<Address>;
}
export interface OrderListParams {
  search?: string;
  status?: OrderStatus;
  customer_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'order_number' | 'order_date' | 'grand_total' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface OrderListResponse {
  items: OrderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface OrderItemResponse {
  id: string;
  order_id: string;
  product_id: string;
  sku: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  discount_amount: number;
  tax_amount: number;
  line_total: number;
  fulfillment_location: string | null;
  created_at: string;
}
export interface OrderItemsResponse {
  items: OrderItemResponse[];
}
export interface InventoryResponse {
  id: string;
  product_id: string;
  sku: string;
  product_name: string;
  location: string;
  total_quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  safety_stock: number;
  reorder_point: number;
  is_low_stock: boolean;
  last_sync_at: string | null;
  updated_at: string;
}
export interface InventoryUpdate {
  total_quantity?: number;
  safety_stock?: number;
  reorder_point?: number;
}
export interface InventoryListParams {
  search?: string;
  location?: string;
  low_stock?: boolean;
  sort_by?: 'sku' | 'available_quantity' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InventoryListResponse {
  items: InventoryResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ReservationResponse {
  id: string;
  order_id: string;
  sku: string;
  quantity: number;
  status: ReservationStatus;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ReservationCreate {
  order_id: string;
  sku: string;
  quantity: number;
  reservation_type?: ReservationType;
}
export interface ReservationListParams {
  order_id?: string;
  sku?: string;
  status?: ReservationStatus;
  sort_by?: 'created_at' | 'expires_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ReservationListResponse {
  items: ReservationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_orders: number;
  orders_today: number;
  pending_fulfillment: number;
  total_revenue: number;
  revenue_today: number;
  low_stock_items: number;
  active_reservations: number;
  orders_by_status: Record<string, number>;
  recent_orders: OrderResponse[];
}
export interface AtpItem {
  sku: string;
  quantity: number;
}
export interface AtpCheckRequest {
  items: AtpItem[];
}
export interface AtpResultItem {
  sku: string;
  requested_quantity: number;
  available_quantity: number;
  is_available: boolean;
}
export interface AtpCheckResponse {
  available: boolean;
  items: AtpResultItem[];
}
export interface CancelOrderRequest {
  cancellation_reason: string;
}