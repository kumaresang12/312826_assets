export const CUISINE_OPTIONS = ['american', 'italian', 'mexican', 'asian', 'indian', 'mediterranean', 'salads', 'sandwiches'] as const;
export type Cuisine = typeof CUISINE_OPTIONS[number];
export const PRICE_RANGE_OPTIONS = ['$', '$$', '$$$'] as const;
export type PriceRange = typeof PRICE_RANGE_OPTIONS[number];
export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];
export const DRIVER_STATUS_OPTIONS = ['available', 'on_delivery', 'offline'] as const;
export type DriverStatus = typeof DRIVER_STATUS_OPTIONS[number];
export const ZONE_OPTIONS = ['nyc_midtown', 'sf_soma', 'la_downtown', 'chicago_loop'] as const;
export type Zone = typeof ZONE_OPTIONS[number];
export const VEHICLE_TYPE_OPTIONS = ['bicycle', 'scooter', 'car'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];
export interface RestaurantResponse {
  id: string;
  name: string;
  cuisine: Cuisine;
  address: string;
  phone: string;
  price_range: PriceRange;
  rating: number;
  avg_delivery_time_minutes: number;
  temperature_guaranteed: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface RestaurantCreate {
  name: string;
  cuisine: Cuisine;
  address: string;
  phone: string;
  price_range: PriceRange;
  avg_delivery_time_minutes?: number;
  temperature_guaranteed?: boolean;
  is_active?: boolean;
}
export interface RestaurantUpdate {
  name?: string;
  cuisine?: Cuisine;
  address?: string;
  phone?: string;
  price_range?: PriceRange;
  avg_delivery_time_minutes?: number;
  temperature_guaranteed?: boolean;
  is_active?: boolean;
  rating?: number;
}
export interface RestaurantListResponse {
  items: RestaurantResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface RestaurantListParams {
  search?: string;
  cuisine?: Cuisine;
  price_range?: PriceRange;
  min_rating?: number;
  max_delivery_time?: number;
  temperature_guaranteed?: boolean;
  sort_by?: 'name' | 'rating' | 'delivery_time' | 'price_range';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MenuItemResponse {
  id: string;
  restaurant_id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  calories: number;
  is_vegetarian: boolean;
  is_vegan: boolean;
  is_gluten_free: boolean;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}
export interface MenuItemCreate {
  name: string;
  description?: string;
  price: number;
  category: string;
  calories?: number;
  is_vegetarian?: boolean;
  is_vegan?: boolean;
  is_gluten_free?: boolean;
  is_available?: boolean;
}
export interface MenuItemUpdate {
  name?: string;
  description?: string;
  price?: number;
  category?: string;
  calories?: number;
  is_vegetarian?: boolean;
  is_vegan?: boolean;
  is_gluten_free?: boolean;
  is_available?: boolean;
}
export interface MenuItemListResponse {
  items: MenuItemResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface MenuItemListParams {
  category?: string;
  is_available?: boolean;
  page?: number;
  page_size?: number;
}
export interface OrderItem {
  menu_item_id: string;
  menu_item_name?: string;
  quantity: number;
  unit_price?: number;
  notes?: string;
}
export interface OrderResponse {
  id: string;
  order_number: string;
  restaurant_id: string;
  restaurant_name: string;
  driver_id: string | null;
  driver_name: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_address: string;
  special_instructions: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  estimated_delivery_time: string;
  actual_delivery_time: string | null;
  delivery_time_minutes: number | null;
  is_late: boolean;
  created_at: string;
  updated_at: string;
}
export interface OrderCreate {
  restaurant_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_address: string;
  special_instructions?: string;
  items: { menu_item_id: string; quantity: number; notes?: string }[];
}
export interface OrderUpdate {
  special_instructions?: string;
  driver_id?: string;
}
export interface OrderListResponse {
  items: OrderResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface OrderListParams {
  status?: OrderStatus;
  customer_email?: string;
  restaurant_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'total_amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DriverResponse {
  id: string;
  name: string;
  phone: string;
  email: string;
  zone: Zone;
  vehicle_type: VehicleType;
  status: DriverStatus;
  on_time_rate: number;
  deliveries_today: number;
  total_deliveries: number;
  created_at: string;
  updated_at: string;
}
export interface DriverCreate {
  name: string;
  phone: string;
  email?: string;
  zone: Zone;
  vehicle_type?: VehicleType;
}
export interface DriverUpdate {
  name?: string;
  phone?: string;
  email?: string;
  zone?: Zone;
  vehicle_type?: VehicleType;
  status?: DriverStatus;
}
export interface DriverListResponse {
  items: DriverResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DriverListParams {
  search?: string;
  status?: DriverStatus;
  zone?: Zone;
  sort_by?: 'name' | 'on_time_rate' | 'deliveries_today';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_orders_today: number;
  orders_pending: number;
  orders_in_progress: number;
  orders_delivered: number;
  on_time_rate: number;
  avg_delivery_time_minutes: number;
  active_drivers: number;
  total_revenue_today: number;
  late_orders_today: number;
}