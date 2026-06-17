export const CUISINE_TYPE_OPTIONS = ['american', 'italian', 'mexican', 'chinese', 'indian', 'thai', 'japanese', 'mediterranean', 'other'] as const;
export type CuisineType = typeof CUISINE_TYPE_OPTIONS[number];
export const RESTAURANT_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type RestaurantStatus = typeof RESTAURANT_STATUS_OPTIONS[number];
export const MENU_CATEGORY_OPTIONS = ['appetizer', 'main', 'dessert', 'beverage', 'side'] as const;
export type MenuCategory = typeof MENU_CATEGORY_OPTIONS[number];
export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];
export const PERIOD_OPTIONS = ['today', 'week', 'month'] as const;
export type Period = typeof PERIOD_OPTIONS[number];

export interface RestaurantResponse {
  id: string;
  name: string;
  description: string | null;
  address: string;
  phone: string;
  email: string | null;
  cuisine_type: CuisineType;
  commission_rate: number;
  status: RestaurantStatus;
  is_open: boolean;
  opening_hours: string | null;
  delivery_radius_miles: number;
  rating: number | null;
  total_orders: number;
  created_at: string;
  updated_at: string;
}

export interface RestaurantCreate {
  name: string;
  address: string;
  phone: string;
  cuisine_type: CuisineType;
  commission_rate: number;
  description?: string;
  email?: string;
  is_open?: boolean;
  opening_hours?: string;
  delivery_radius_miles?: number;
}

export interface RestaurantUpdate {
  name?: string;
  description?: string;
  address?: string;
  phone?: string;
  email?: string;
  cuisine_type?: CuisineType;
  commission_rate?: number;
  status?: RestaurantStatus;
  is_open?: boolean;
  opening_hours?: string;
  delivery_radius_miles?: number;
}

export interface MenuItemResponse {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  name: string;
  description: string | null;
  price: number;
  category: MenuCategory;
  is_available: boolean;
  prep_time_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface MenuItemCreate {
  restaurant_id: string;
  name: string;
  price: number;
  category: MenuCategory;
  description?: string;
  is_available?: boolean;
  prep_time_minutes?: number;
}

export interface MenuItemUpdate {
  name?: string;
  description?: string;
  price?: number;
  category?: MenuCategory;
  is_available?: boolean;
  prep_time_minutes?: number;
}

export interface OrderItemInput {
  menu_item_id: string;
  quantity: number;
  special_instructions?: string;
}

export interface OrderItemResponse {
  id: string;
  menu_item_id: string;
  menu_item_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  special_instructions: string | null;
}

export interface OrderResponse {
  id: string;
  order_number: string;
  restaurant_id: string;
  restaurant_name: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  delivery_address: string;
  delivery_notes: string | null;
  status: OrderStatus;
  items: OrderItemResponse[];
  subtotal: number;
  delivery_fee: number;
  platform_fee: number;
  commission_amount: number;
  total_amount: number;
  restaurant_payout: number;
  estimated_delivery_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface OrderCreate {
  restaurant_id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  customer_email?: string;
  delivery_notes?: string;
  items: OrderItemInput[];
}

export interface OrderUpdate {
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  delivery_address?: string;
  delivery_notes?: string;
  status?: OrderStatus;
}

export interface DashboardStats {
  total_orders: number;
  pending_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  total_revenue: number;
  total_commission: number;
  average_order_value: number;
  active_restaurants: number;
  on_time_delivery_rate: number;
}

export interface RestaurantListParams {
  search?: string;
  cuisine_type?: CuisineType;
  status?: RestaurantStatus;
  is_open?: boolean;
  sort_by?: 'name' | 'rating' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface RestaurantListResponse {
  items: RestaurantResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MenuItemListParams {
  restaurant_id?: string;
  category?: MenuCategory;
  is_available?: boolean;
  search?: string;
  sort_by?: 'name' | 'price' | 'created_at';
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

export interface OrderListParams {
  restaurant_id?: string;
  status?: OrderStatus;
  customer_name?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'total_amount' | 'order_number';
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

export interface DashboardStatsParams {
  restaurant_id?: string;
  period?: Period;
}