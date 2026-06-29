export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];
export const ORDER_STATUS_UPDATE_OPTIONS = ['confirmed', 'preparing', 'ready', 'picked_up', 'delivered', 'cancelled'] as const;
export type OrderStatusUpdate = typeof ORDER_STATUS_UPDATE_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['upi', 'card', 'wallet', 'cod'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'paid', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const RIDER_STATUS_OPTIONS = ['available', 'busy', 'offline'] as const;
export type RiderStatus = typeof RIDER_STATUS_OPTIONS[number];
export interface OrderResponse {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  status: OrderStatus;
  total_amount: number;
  item_count: number;
  estimated_delivery_time: string;
  actual_delivery_time: string | null;
  rider_id: string | null;
  rider_name: string | null;
  is_late: boolean;
  delay_minutes: number | null;
  created_at: string;
  updated_at: string;
}
export interface OrderItemResponse {
  id: string;
  menu_item_id: string;
  menu_item_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  notes: string | null;
}
export interface OrderDetailResponse {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_latitude: number;
  delivery_longitude: number;
  status: OrderStatus;
  total_amount: number;
  subtotal: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  estimated_delivery_time: string;
  actual_delivery_time: string | null;
  rider_id: string | null;
  rider_name: string | null;
  rider_phone: string | null;
  is_late: boolean;
  delay_minutes: number | null;
  compensation_amount: number | null;
  special_instructions: string | null;
  items: OrderItemResponse[];
  created_at: string;
  updated_at: string;
}
export interface OrderStatusUpdateRequest {
  status: OrderStatusUpdate;
  cancellation_reason?: string | null;
}
export interface AssignRiderRequest {
  rider_id: string;
}
export interface OrderListParams {
  status?: OrderStatus;
  date_from?: string;
  date_to?: string;
  search?: string;
  sort_by?: 'created_at' | 'total_amount' | 'estimated_delivery_time';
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
export interface MenuItemResponse {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category_id: string;
  category_name: string;
  image_url: string | null;
  is_available: boolean;
  is_vegetarian: boolean;
  is_bestseller: boolean;
  prep_time_minutes: number;
  created_at: string;
  updated_at: string;
}
export interface MenuItemCreateRequest {
  name: string;
  description?: string | null;
  price: number;
  category_id: string;
  image_url?: string | null;
  is_available?: boolean;
  is_vegetarian?: boolean;
  is_bestseller?: boolean;
  prep_time_minutes: number;
}
export interface MenuItemUpdateRequest {
  name?: string;
  description?: string | null;
  price?: number;
  category_id?: string;
  image_url?: string | null;
  is_available?: boolean;
  is_vegetarian?: boolean;
  is_bestseller?: boolean;
  prep_time_minutes?: number;
}
export interface AvailabilityUpdateRequest {
  is_available: boolean;
}
export interface MenuItemListParams {
  category?: string;
  is_available?: boolean;
  search?: string;
  sort_by?: 'name' | 'price' | 'created_at' | 'prep_time_minutes';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MenuItemListResponse {
  items: MenuItemResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CategoryResponse {
  id: string;
  name: string;
  display_order: number;
  item_count: number;
  created_at: string;
}
export interface CategoryCreateRequest {
  name: string;
  display_order?: number;
}
export interface CategoryUpdateRequest {
  name?: string;
  display_order?: number;
}
export interface CategoryListResponse {
  items: CategoryResponse[];
}
export interface RiderResponse {
  id: string;
  name: string;
  phone: string;
  status: RiderStatus;
  current_latitude: number | null;
  current_longitude: number | null;
  rating: number;
  total_deliveries: number;
}
export interface RiderListParams {
  status?: RiderStatus;
  page?: number;
  page_size?: number;
}
export interface RiderListResponse {
  items: RiderResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStatsResponse {
  total_orders: number;
  pending_orders: number;
  preparing_orders: number;
  ready_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  total_revenue: number;
  average_delivery_time_minutes: number;
  on_time_delivery_rate: number;
  orders_with_compensation: number;
  total_compensation_amount: number;
}
export interface DashboardStatsParams {
  date_from?: string;
  date_to?: string;
}