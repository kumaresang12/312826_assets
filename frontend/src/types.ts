export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, any> | null;
}

export const CUISINE_TYPE_OPTIONS = ['north_indian', 'south_indian', 'chinese', 'italian', 'continental', 'street_food', 'desserts', 'beverages'] as const;
export type CuisineType = typeof CUISINE_TYPE_OPTIONS[number];

export interface RestaurantRequest {
  name: string;
  address: string;
  city: string;
  cuisine_type: CuisineType;
  phone: string;
  owner_name: string;
  description?: string;
  opening_hours?: string;
  delivery_fee?: number;
  min_order_amount?: number;
  estimated_delivery_time?: number;
}

export interface RestaurantResponse {
  id: string;
  name: string;
  address: string;
  city: string;
  cuisine_type: CuisineType;
  phone: string;
  owner_name: string;
  description?: string;
  opening_hours?: string;
  delivery_fee?: number;
  min_order_amount?: number;
  estimated_delivery_time?: number;
  rating?: number;
  total_orders?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RestaurantsListParams {
  city?: string;
  cuisine?: string;
  search?: string;
  rating_min?: number;
  delivery_time_max?: number;
  page?: number;
  page_size?: number;
}

export interface RestaurantsListResponse {
  items: RestaurantResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const PAYMENT_METHOD_OPTIONS = ['cod', 'upi', 'card'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export interface OrderRequest {
  restaurant_id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  items: string;
  special_instructions?: string;
  payment_method: PaymentMethod;
}

export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export interface OrderResponse {
  id: string;
  order_number: string;
  restaurant_id: string;
  restaurant_name: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  items: string;
  special_instructions?: string;
  payment_method: PaymentMethod;
  total_amount: number;
  delivery_fee: number;
  status: OrderStatus;
  delivery_partner_id?: string | null;
  delivery_partner_name?: string | null;
  estimated_delivery_time: string;
  created_at: string;
  updated_at: string;
}

export interface OrdersListParams {
  status?: OrderStatus;
  restaurant_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface OrdersListResponse {
  items: OrderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface OrderStatusRequest {
  status: OrderStatus;
  delivery_partner_id?: string | null;
}

export const VEHICLE_TYPE_OPTIONS = ['bike', 'scooter', 'cycle'] as const;
export type VehicleType = typeof VEHICLE_TYPE_OPTIONS[number];

export interface DeliveryPartnerRequest {
  name: string;
  phone: string;
  vehicle_type: VehicleType;
  vehicle_number?: string;
  city: string;
  current_latitude?: number;
  current_longitude?: number;
}

export const DELIVERY_PARTNER_STATUS_OPTIONS = ['available', 'busy', 'offline'] as const;
export type DeliveryPartnerStatus = typeof DELIVERY_PARTNER_STATUS_OPTIONS[number];

export interface DeliveryPartnerResponse {
  id: string;
  name: string;
  phone: string;
  vehicle_type: VehicleType;
  vehicle_number?: string;
  city: string;
  current_latitude?: number;
  current_longitude?: number;
  status: DeliveryPartnerStatus;
  rating?: number;
  total_deliveries?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DeliveryPartnersListParams {
  status?: DeliveryPartnerStatus;
  city?: string;
  page?: number;
  page_size?: number;
}

export interface DeliveryPartnersListResponse {
  items: DeliveryPartnerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AnalyticsResponse {
  total_orders?: number;
  total_revenue?: number;
  active_restaurants?: number;
  active_delivery_partners?: number;
  average_delivery_time?: number;
  order_completion_rate?: number;
  top_cuisines?: Array<{
    cuisine: string;
    order_count: number;
  }>;
}

export interface HealthResponse {
  status: string;
}