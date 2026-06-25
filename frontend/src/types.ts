export const RESTAURANT_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type RestaurantStatus = typeof RESTAURANT_STATUS_OPTIONS[number];

export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'paid', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['card', 'upi', 'wallet', 'cod'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const VEHICLE_TYPE_OPTIONS = ['bicycle', 'motorcycle', 'scooter'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];

export const PARTNER_STATUS_OPTIONS = ['available', 'on_delivery', 'offline'] as const;
export type PartnerStatus = typeof PARTNER_STATUS_OPTIONS[number];

export interface RestaurantResponse {
  id: string;
  name: string;
  description: string | null;
  address: string;
  phone: string;
  email: string | null;
  cuisine_type: string;
  fssai_license_number: string | null;
  commission_rate: number;
  rating: number | null;
  total_orders: number;
  average_prep_time_minutes: number;
  is_featured: boolean;
  status: RestaurantStatus;
  created_at: string;
  updated_at: string;
}

export interface RestaurantCreate {
  name: string;
  description?: string;
  address: string;
  phone: string;
  email?: string;
  cuisine_type: string;
  fssai_license_number?: string;
  commission_rate: number;
  average_prep_time_minutes?: number;
  is_featured?: boolean;
  status?: RestaurantStatus;
}

export interface RestaurantUpdate {
  name?: string;
  description?: string;
  address?: string;
  phone?: string;
  email?: string;
  cuisine_type?: string;
  fssai_license_number?: string;
  commission_rate?: number;
  average_prep_time_minutes?: number;
  is_featured?: boolean;
  status?: RestaurantStatus;
}

export interface RestaurantListParams {
  search?: string;
  status?: RestaurantStatus;
  cuisine_type?: string;
  is_featured?: boolean;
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

export interface MenuItemResponse {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  is_vegetarian: boolean;
  is_available: boolean;
  prep_time_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface MenuItemCreate {
  restaurant_id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  is_vegetarian?: boolean;
  is_available?: boolean;
  prep_time_minutes?: number;
}

export interface MenuItemUpdate {
  name?: string;
  description?: string;
  price?: number;
  category?: string;
  is_vegetarian?: boolean;
  is_available?: boolean;
  prep_time_minutes?: number;
}

export interface MenuItemListParams {
  restaurant_id?: string;
  search?: string;
  category?: string;
  is_vegetarian?: boolean;
  is_available?: boolean;
  min_price?: number;
  max_price?: number;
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

export interface OrderItemInput {
  menu_item_id: string;
  quantity: number;
}

export interface OrderItemResponse {
  menu_item_id: string;
  menu_item_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface OrderResponse {
  id: string;
  order_number: string;
  restaurant_id: string;
  restaurant_name: string;
  delivery_partner_id: string | null;
  delivery_partner_name: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  delivery_address: string;
  delivery_instructions: string | null;
  items: OrderItemResponse[];
  subtotal: number;
  delivery_fee: number;
  taxes: number;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  status: OrderStatus;
  estimated_delivery_time: string | null;
  actual_delivery_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderCreate {
  restaurant_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  delivery_address: string;
  delivery_instructions?: string;
  items: OrderItemInput[];
  payment_method: PaymentMethod;
}

export interface OrderUpdate {
  delivery_address?: string;
  delivery_instructions?: string;
  status?: OrderStatus;
  payment_status?: PaymentStatus;
}

export interface OrderListParams {
  search?: string;
  status?: OrderStatus;
  restaurant_id?: string;
  delivery_partner_id?: string;
  payment_status?: PaymentStatus;
  from_date?: string;
  to_date?: string;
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

export interface DeliveryPartnerResponse {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  vehicle_type: VehicleType;
  vehicle_number: string;
  license_number: string | null;
  status: PartnerStatus;
  rating: number | null;
  total_deliveries: number;
  created_at: string;
  updated_at: string;
}

export interface DeliveryPartnerCreate {
  name: string;
  phone: string;
  email?: string;
  vehicle_type: VehicleType;
  vehicle_number: string;
  license_number?: string;
  status?: PartnerStatus;
}

export interface DeliveryPartnerUpdate {
  name?: string;
  phone?: string;
  email?: string;
  vehicle_type?: VehicleType;
  vehicle_number?: string;
  license_number?: string;
  status?: PartnerStatus;
}

export interface DeliveryPartnerListParams {
  search?: string;
  status?: PartnerStatus;
  vehicle_type?: VehicleType;
  sort_by?: 'name' | 'rating' | 'total_deliveries' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DeliveryPartnerListResponse {
  items: DeliveryPartnerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_orders: number;
  total_revenue: number;
  active_restaurants: number;
  active_delivery_partners: number;
  pending_orders: number;
  orders_in_progress: number;
  delivered_today: number;
  average_delivery_time_minutes: number | null;
  on_time_delivery_rate: number | null;
}

export interface DashboardStatsParams {
  from_date?: string;
  to_date?: string;
}