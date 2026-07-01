export const CUISINE_TYPE_OPTIONS = ['indian', 'chinese', 'italian', 'mexican', 'american', 'thai', 'japanese', 'other'] as const;
export type CuisineType = typeof CUISINE_TYPE_OPTIONS[number];
export const RESTAURANT_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type RestaurantStatus = typeof RESTAURANT_STATUS_OPTIONS[number];
export const MENU_CATEGORY_OPTIONS = ['starter', 'main', 'dessert', 'beverage', 'side'] as const;
export type MenuCategory = typeof MENU_CATEGORY_OPTIONS[number];
export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['card', 'upi', 'wallet', 'corporate_account'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const PLAN_TYPE_OPTIONS = ['office_pass', 'premium_pass', 'corporate_pass'] as const;
export type PlanType = typeof PLAN_TYPE_OPTIONS[number];
export const SUBSCRIPTION_STATUS_OPTIONS = ['active', 'expired', 'cancelled', 'pending'] as const;
export type SubscriptionStatus = typeof SUBSCRIPTION_STATUS_OPTIONS[number];
export const CLUSTER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type ClusterStatus = typeof CLUSTER_STATUS_OPTIONS[number];
export const TIME_SLOT_STATUS_OPTIONS = ['available', 'limited', 'full'] as const;
export type TimeSlotStatus = typeof TIME_SLOT_STATUS_OPTIONS[number];
export interface TimeSlotResponse {
  id: string;
  slot_time: string;
  date: string;
  capacity: number;
  booked_count: number;
  availability_percentage: number;
  is_surge_pricing: boolean;
  surge_multiplier: number;
  cluster_id: string | null;
  status: TimeSlotStatus;
  created_at: string;
  updated_at: string;
}
export interface RestaurantCreate {
  name: string;
  cuisine_type: CuisineType;
  address: string;
  phone: string;
  email?: string;
  prep_time_minutes: number;
  commission_rate?: number;
  cluster_id?: string;
  status?: RestaurantStatus;
}
export interface RestaurantUpdate {
  name?: string;
  cuisine_type?: CuisineType;
  address?: string;
  phone?: string;
  email?: string;
  prep_time_minutes?: number;
  commission_rate?: number;
  cluster_id?: string;
  status?: RestaurantStatus;
  rating?: number;
}
export interface RestaurantResponse {
  id: string;
  name: string;
  cuisine_type: CuisineType;
  address: string;
  phone: string;
  email: string;
  prep_time_minutes: number;
  commission_rate: number;
  cluster_id: string | null;
  status: RestaurantStatus;
  rating: number;
  total_orders: number;
  created_at: string;
  updated_at: string;
}
export interface MenuItemCreate {
  restaurant_id: string;
  name: string;
  description?: string;
  price: number;
  category: MenuCategory;
  is_vegetarian?: boolean;
  is_available?: boolean;
  prep_time_minutes?: number;
}
export interface MenuItemUpdate {
  name?: string;
  description?: string;
  price?: number;
  category?: MenuCategory;
  is_vegetarian?: boolean;
  is_available?: boolean;
  prep_time_minutes?: number;
}
export interface MenuItemResponse {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  name: string;
  description: string;
  price: number;
  category: MenuCategory;
  is_vegetarian: boolean;
  is_available: boolean;
  prep_time_minutes: number;
  created_at: string;
  updated_at: string;
}
export interface OrderItemInput {
  menu_item_id: string;
  quantity: number;
  special_instructions?: string;
}
export interface OrderCreate {
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  delivery_address: string;
  time_slot_id: string;
  subscription_id?: string;
  cluster_id?: string;
  items: OrderItemInput[];
  payment_method?: PaymentMethod;
  special_instructions?: string;
}
export interface OrderUpdate {
  status?: OrderStatus;
  delivery_address?: string;
  special_instructions?: string;
}
export interface OrderItemResponse {
  menu_item_id: string;
  menu_item_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  special_instructions: string;
}
export interface OrderResponse {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_address: string;
  time_slot_id: string;
  time_slot_time: string;
  subscription_id: string | null;
  cluster_id: string | null;
  items: OrderItemResponse[];
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  status: OrderStatus;
  special_instructions: string;
  estimated_delivery_time: string;
  actual_delivery_time: string | null;
  created_at: string;
  updated_at: string;
}
export interface SubscriptionCreate {
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  plan_type: PlanType;
  corporate_name?: string;
  cluster_id?: string;
}
export interface SubscriptionUpdate {
  plan_type?: PlanType;
  status?: SubscriptionStatus;
  auto_renew?: boolean;
}
export interface SubscriptionResponse {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  plan_type: PlanType;
  plan_price: number;
  corporate_name: string | null;
  cluster_id: string | null;
  status: SubscriptionStatus;
  start_date: string;
  end_date: string;
  auto_renew: boolean;
  total_orders: number;
  total_savings: number;
  created_at: string;
  updated_at: string;
}
export interface OfficeClusterCreate {
  name: string;
  address: string;
  delivery_zone: string;
  total_employees?: number;
  contact_person?: string;
  contact_email?: string;
  contact_phone?: string;
  has_lobby_delivery?: boolean;
  has_digital_locker?: boolean;
  status?: ClusterStatus;
}
export interface OfficeClusterUpdate {
  name?: string;
  address?: string;
  delivery_zone?: string;
  total_employees?: number;
  contact_person?: string;
  contact_email?: string;
  contact_phone?: string;
  has_lobby_delivery?: boolean;
  has_digital_locker?: boolean;
  status?: ClusterStatus;
}
export interface OfficeClusterResponse {
  id: string;
  name: string;
  address: string;
  delivery_zone: string;
  total_employees: number;
  contact_person: string;
  contact_email: string;
  contact_phone: string;
  has_lobby_delivery: boolean;
  has_digital_locker: boolean;
  status: ClusterStatus;
  active_subscriptions: number;
  total_orders_today: number;
  created_at: string;
  updated_at: string;
}
export interface OrdersByStatus {
  pending: number;
  confirmed: number;
  preparing: number;
  ready: number;
  out_for_delivery: number;
  delivered: number;
  cancelled: number;
}
export interface TopRestaurant {
  id: string;
  name: string;
  total_orders: number;
  revenue: number;
}
export interface DashboardStatsResponse {
  total_orders_today: number;
  total_revenue_today: number;
  active_subscriptions: number;
  on_time_delivery_rate: number;
  average_delivery_time_minutes: number;
  active_restaurants: number;
  active_clusters: number;
  subscription_conversion_rate: number;
  orders_by_status: OrdersByStatus;
  top_restaurants: TopRestaurant[];
}
export interface TimeSlotsListParams {
  date: string;
  cluster_id?: string;
}
export interface RestaurantsListParams {
  search?: string;
  cuisine_type?: CuisineType;
  status?: RestaurantStatus;
  cluster_id?: string;
  sort_by?: 'name' | 'rating' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MenuItemsListParams {
  restaurant_id?: string;
  search?: string;
  category?: MenuCategory;
  is_vegetarian?: boolean;
  is_available?: boolean;
  sort_by?: 'name' | 'price' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface OrdersListParams {
  search?: string;
  status?: OrderStatus;
  subscription_id?: string;
  time_slot_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'order_number' | 'total_amount' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SubscriptionsListParams {
  search?: string;
  plan_type?: PlanType;
  status?: SubscriptionStatus;
  sort_by?: 'customer_name' | 'plan_type' | 'start_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ClustersListParams {
  search?: string;
  status?: ClusterStatus;
  sort_by?: 'name' | 'total_employees' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStatsParams {
  date_from?: string;
  date_to?: string;
}
export interface ListResponse<T> {
  items: T[];
  total: number;
  page?: number;
  page_size?: number;
}