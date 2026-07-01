export interface RestaurantResponse {
  id: string;
  name: string;
  cuisine_type: string;
  address: string;
  phone: string;
  description: string;
  is_lunch_express: boolean;
  avg_prep_time: number;
  rating: number;
  commission_rate: number;
  created_at: string;
  updated_at: string;
}
export interface RestaurantCreate {
  name: string;
  cuisine_type: string;
  address: string;
  phone: string;
  description?: string;
  is_lunch_express?: boolean;
  avg_prep_time?: number;
  rating?: number;
  commission_rate?: number;
}
export interface RestaurantUpdate {
  name?: string;
  cuisine_type?: string;
  address?: string;
  phone?: string;
  description?: string;
  is_lunch_express?: boolean;
  avg_prep_time?: number;
  rating?: number;
  commission_rate?: number;
}
export interface RestaurantListParams {
  search?: string;
  category?: 'lunch_ready' | 'hot_favorites' | 'healthy' | 'value';
  cuisine_type?: string;
  min_rating?: number;
  max_prep_time?: number;
  is_lunch_express?: boolean;
  sort_by?: 'name' | 'rating' | 'avg_prep_time' | 'created_at';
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
export const RESTAURANT_CATEGORY_OPTIONS = ['lunch_ready', 'hot_favorites', 'healthy', 'value'] as const;
export type RestaurantCategory = typeof RESTAURANT_CATEGORY_OPTIONS[number];
export const MENU_ITEM_CATEGORY_OPTIONS = ['executive_power', 'budget', 'group', 'wellness'] as const;
export type MenuItemCategory = typeof MENU_ITEM_CATEGORY_OPTIONS[number];
export interface MenuItemResponse {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  name: string;
  description: string;
  price: number;
  prep_time_minutes: number;
  category: MenuItemCategory;
  calories: number;
  protein_grams: number;
  allergens: string;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}
export interface MenuItemCreate {
  restaurant_id: string;
  name: string;
  description?: string;
  price: number;
  prep_time_minutes: number;
  category?: MenuItemCategory;
  calories?: number;
  protein_grams?: number;
  allergens?: string;
  is_available?: boolean;
}
export interface MenuItemUpdate {
  name?: string;
  description?: string;
  price?: number;
  prep_time_minutes?: number;
  category?: MenuItemCategory;
  calories?: number;
  protein_grams?: number;
  allergens?: string;
  is_available?: boolean;
}
export interface MenuItemListParams {
  restaurant_id?: string;
  search?: string;
  category?: MenuItemCategory;
  max_price?: number;
  max_calories?: number;
  is_available?: boolean;
  sort_by?: 'name' | 'price' | 'prep_time_minutes' | 'calories' | 'created_at';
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
export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];
export interface OrderItem {
  menu_item_id: string;
  menu_item_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}
export interface OrderItemInput {
  menu_item_id: string;
  quantity: number;
}
export interface OrderResponse {
  id: string;
  order_number: string;
  restaurant_id: string;
  restaurant_name: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  delivery_address: string;
  requested_delivery_time: string;
  special_instructions: string;
  status: OrderStatus;
  subtotal: number;
  delivery_fee: number;
  service_fee: number;
  total_amount: number;
  is_premium_delivery: boolean;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}
export interface OrderCreate {
  restaurant_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  delivery_address: string;
  requested_delivery_time?: string;
  special_instructions?: string;
  is_premium_delivery?: boolean;
  items: OrderItemInput[];
}
export interface OrderUpdate {
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  delivery_address?: string;
  requested_delivery_time?: string;
  special_instructions?: string;
  is_premium_delivery?: boolean;
  status?: OrderStatus;
}
export interface OrderListParams {
  search?: string;
  status?: OrderStatus;
  restaurant_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'order_number' | 'total_amount' | 'status' | 'created_at' | 'requested_delivery_time';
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
export const RIDER_STATUS_OPTIONS = ['available', 'on_delivery', 'offline', 'on_break'] as const;
export type RiderStatus = typeof RIDER_STATUS_OPTIONS[number];
export const RIDER_ZONE_OPTIONS = ['nyc_midtown', 'sf_soma', 'la_downtown', 'chicago_loop'] as const;
export type RiderZone = typeof RIDER_ZONE_OPTIONS[number];
export interface RiderResponse {
  id: string;
  name: string;
  phone: string;
  email: string;
  zone: RiderZone;
  status: RiderStatus;
  is_lunch_fleet: boolean;
  hourly_rate: number;
  rating: number;
  total_deliveries: number;
  on_time_rate: number;
  created_at: string;
  updated_at: string;
}
export interface RiderCreate {
  name: string;
  phone: string;
  email?: string;
  zone: RiderZone;
  is_lunch_fleet?: boolean;
  hourly_rate?: number;
}
export interface RiderUpdate {
  name?: string;
  phone?: string;
  email?: string;
  zone?: RiderZone;
  is_lunch_fleet?: boolean;
  hourly_rate?: number;
  status?: RiderStatus;
}
export interface RiderListParams {
  search?: string;
  status?: RiderStatus;
  zone?: RiderZone;
  is_lunch_fleet?: boolean;
  sort_by?: 'name' | 'rating' | 'total_deliveries' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RiderListResponse {
  items: RiderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export const DELIVERY_STATUS_OPTIONS = ['assigned', 'picked_up', 'in_transit', 'delivered', 'failed'] as const;
export type DeliveryStatus = typeof DELIVERY_STATUS_OPTIONS[number];
export interface DeliveryResponse {
  id: string;
  delivery_number: string;
  order_id: string;
  order_number: string;
  rider_id: string;
  rider_name: string;
  status: DeliveryStatus;
  estimated_delivery_time: string;
  actual_delivery_time: string;
  current_temperature: number;
  is_on_time: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface DeliveryCreate {
  order_id: string;
  rider_id: string;
  estimated_delivery_time?: string;
  notes?: string;
}
export interface DeliveryUpdate {
  rider_id?: string;
  estimated_delivery_time?: string;
  actual_delivery_time?: string;
  current_temperature?: number;
  notes?: string;
  status?: DeliveryStatus;
}
export interface DeliveryListParams {
  search?: string;
  status?: DeliveryStatus;
  rider_id?: string;
  date_from?: string;
  date_to?: string;
  is_on_time?: boolean;
  sort_by?: 'delivery_number' | 'status' | 'created_at' | 'estimated_delivery_time';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DeliveryListResponse {
  items: DeliveryResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}