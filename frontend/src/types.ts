export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface RestaurantRequest {
  name: string;
  phone: string;
  email?: string;
  address: string;
  cuisine_type: string;
  tier: RestaurantTier;
  commission_rate?: number;
  status?: RestaurantStatus;
}

export interface RestaurantResponse {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string;
  cuisine_type: string;
  tier: RestaurantTier;
  commission_rate: number;
  rating: number;
  status: RestaurantStatus;
  created_at: string;
  updated_at: string;
}

export const RESTAURANT_TIER_OPTIONS = ['Tier A', 'Tier B', 'Tier C'] as const;
export type RestaurantTier = typeof RESTAURANT_TIER_OPTIONS[number];

export const RESTAURANT_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type RestaurantStatus = typeof RESTAURANT_STATUS_OPTIONS[number];

export interface OrderItem {
  name: string;
  quantity: number;
  price: number;
}

export interface OrderRequest {
  restaurant_id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  items: OrderItem[];
  special_instructions?: string;
}

export interface OrderUpdateRequest {
  status?: OrderStatus;
  delivery_partner_id?: string | null;
}

export interface OrderResponse {
  id: string;
  order_number: string;
  restaurant_id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  status: OrderStatus;
  delivery_partner_id: string | null;
  special_instructions: string | null;
  estimated_delivery_time: string | null;
  created_at: string;
  updated_at: string;
}

export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export interface DeliveryPartnerRequest {
  name: string;
  phone: string;
  email?: string;
  partner_type: PartnerType;
  hub_id: string;
  vehicle_number?: string;
  status?: DeliveryPartnerStatus;
}

export interface DeliveryPartnerResponse {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  partner_type: PartnerType;
  hub_id: string;
  vehicle_number: string | null;
  rating: number;
  orders_today: number;
  status: DeliveryPartnerStatus;
  created_at: string;
  updated_at: string;
}

export const PARTNER_TYPE_OPTIONS = ['in_house', 'gig_worker'] as const;
export type PartnerType = typeof PARTNER_TYPE_OPTIONS[number];

export const DELIVERY_PARTNER_STATUS_OPTIONS = ['active', 'inactive', 'busy'] as const;
export type DeliveryPartnerStatus = typeof DELIVERY_PARTNER_STATUS_OPTIONS[number];

export interface HubRequest {
  name: string;
  city: HubCity;
  address: string;
  daily_capacity: number;
  area_sqft?: number;
  status?: HubStatus;
}

export interface HubResponse {
  id: string;
  name: string;
  city: HubCity;
  address: string;
  daily_capacity: number;
  area_sqft: number | null;
  orders_today: number;
  utilization_percent: number;
  status: HubStatus;
  created_at: string;
  updated_at: string;
}

export const HUB_CITY_OPTIONS = ['bangalore', 'mumbai', 'delhi_ncr'] as const;
export type HubCity = typeof HUB_CITY_OPTIONS[number];

export const HUB_STATUS_OPTIONS = ['active', 'inactive', 'maintenance'] as const;
export type HubStatus = typeof HUB_STATUS_OPTIONS[number];

export const ORDER_SORT_OPTIONS = ['order_number', 'total_amount', 'created_at'] as const;
export type OrderSort = typeof ORDER_SORT_OPTIONS[number];

export const RESTAURANT_SORT_OPTIONS = ['name', 'rating', 'created_at'] as const;
export type RestaurantSort = typeof RESTAURANT_SORT_OPTIONS[number];

export const PARTNER_SORT_OPTIONS = ['name', 'rating', 'orders_today'] as const;
export type PartnerSort = typeof PARTNER_SORT_OPTIONS[number];

export const HUB_SORT_OPTIONS = ['name', 'daily_capacity', 'orders_today'] as const;
export type HubSort = typeof HUB_SORT_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export interface RestaurantListParams {
  search?: string;
  cuisine?: string;
  tier?: RestaurantTier;
  status?: RestaurantStatus;
  sort_by?: RestaurantSort;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface RestaurantListResponse {
  data: RestaurantResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface OrderListParams {
  search?: string;
  status?: OrderStatus;
  restaurant_id?: string;
  customer_phone?: string;
  sort_by?: OrderSort;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface OrderListResponse {
  data: OrderResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DeliveryPartnerListParams {
  search?: string;
  partner_type?: PartnerType;
  status?: DeliveryPartnerStatus;
  hub_id?: string;
  sort_by?: PartnerSort;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface DeliveryPartnerListResponse {
  data: DeliveryPartnerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface HubListParams {
  city?: HubCity;
  status?: HubStatus;
  sort_by?: HubSort;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface HubListResponse {
  data: HubResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface HealthResponse {
  status: string;
}