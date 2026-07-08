export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface RestaurantRequest {
  name: string;
  description?: string;
  cuisine_type: CuisineType;
  address: string;
  neighborhood?: string;
  phone: string;
  email: string;
  website?: string;
  price_range: PriceRange;
  delivery_available?: boolean;
  pickup_available?: boolean;
  delivery_fee?: number;
  minimum_order?: number;
  average_delivery_time?: number;
  commission_rate?: number;
}

export interface RestaurantResponse {
  id: string;
  name: string;
  description?: string;
  cuisine_type: CuisineType;
  address: string;
  neighborhood?: string;
  phone: string;
  email: string;
  website?: string;
  price_range: PriceRange;
  delivery_available: boolean;
  pickup_available: boolean;
  delivery_fee?: number;
  minimum_order?: number;
  average_delivery_time?: number;
  commission_rate?: number;
  rating?: number;
  review_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RestaurantListParams {
  search?: string;
  cuisine?: CuisineType;
  price_range?: PriceRange[];
  neighborhood?: string;
  rating_min?: number;
  delivery_available?: boolean;
  sort_by?: SortBy;
  order?: Order;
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

export interface OfferRequest {
  restaurant_id: string;
  title: string;
  description?: string;
  offer_type: OfferType;
  discount_value?: number;
  minimum_order_value?: number;
  maximum_discount?: number;
  valid_from: string;
  valid_until: string;
  usage_limit?: number;
  terms_conditions?: string;
}

export interface OfferResponse {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  title: string;
  description?: string;
  offer_type: OfferType;
  discount_value?: number;
  minimum_order_value?: number;
  maximum_discount?: number;
  valid_from: string;
  valid_until: string;
  usage_limit?: number;
  usage_count: number;
  terms_conditions?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OfferListParams {
  restaurant_id?: string;
  offer_type?: OfferType;
  active?: boolean;
  page?: number;
  page_size?: number;
}

export interface OfferListResponse {
  items: OfferResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface OrderRequest {
  restaurant_id: string;
  customer_email: string;
  customer_name?: string;
  customer_phone: string;
  delivery_type: DeliveryType;
  delivery_address?: string;
  special_instructions?: string;
  items: string;
  offer_id?: string;
  loyalty_points_used?: number;
}

export interface OrderUpdateRequest {
  status?: OrderStatus;
  estimated_delivery_time?: string;
  tracking_url?: string;
  cancellation_reason?: string;
}

export interface OrderResponse {
  id: string;
  order_number: string;
  restaurant_id: string;
  restaurant_name: string;
  customer_email: string;
  customer_name?: string;
  customer_phone: string;
  status: OrderStatus;
  delivery_type: DeliveryType;
  delivery_address?: string;
  special_instructions?: string;
  items: string;
  subtotal: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  offer_id?: string;
  loyalty_points_used?: number;
  loyalty_points_earned: number;
  estimated_delivery_time?: string;
  tracking_url?: string;
  cancellation_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface OrderListParams {
  restaurant_id?: string;
  status?: OrderStatus;
  delivery_type?: DeliveryType;
  date_from?: string;
  date_to?: string;
  sort_by?: OrderSortBy;
  order?: Order;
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

export interface LoyaltyPointsResponse {
  balance: number;
  tier: LoyaltyTier;
  transactions: LoyaltyTransactionListResponse;
}

export interface LoyaltyTransactionResponse {
  id: string;
  customer_email: string;
  transaction_type: TransactionType;
  points: number;
  order_id?: string;
  description?: string;
  created_at: string;
}

export interface LoyaltyTransactionListResponse {
  items: LoyaltyTransactionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LoyaltyPointsParams {
  customer_email?: string;
  page?: number;
  page_size?: number;
}

export interface RedeemRequest {
  customer_email: string;
  points_to_redeem: number;
  order_id: string;
}

export const CUISINE_TYPE_OPTIONS = ['indian', 'chinese', 'italian', 'mexican', 'thai', 'american'] as const;
export type CuisineType = typeof CUISINE_TYPE_OPTIONS[number];

export const PRICE_RANGE_OPTIONS = ['$', '$$', '$$$'] as const;
export type PriceRange = typeof PRICE_RANGE_OPTIONS[number];

export const SORT_BY_OPTIONS = ['rating', 'distance', 'delivery_time', 'price'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const OFFER_TYPE_OPTIONS = ['percentage', 'fixed_amount', 'free_delivery', 'buy_one_get_one'] as const;
export type OfferType = typeof OFFER_TYPE_OPTIONS[number];

export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export const DELIVERY_TYPE_OPTIONS = ['pickup', 'delivery'] as const;
export type DeliveryType = typeof DELIVERY_TYPE_OPTIONS[number];

export const ORDER_SORT_BY_OPTIONS = ['created_at', 'total_amount', 'delivery_time'] as const;
export type OrderSortBy = typeof ORDER_SORT_BY_OPTIONS[number];

export const LOYALTY_TIER_OPTIONS = ['bronze', 'silver', 'gold', 'platinum'] as const;
export type LoyaltyTier = typeof LOYALTY_TIER_OPTIONS[number];

export const TRANSACTION_TYPE_OPTIONS = ['earned', 'redeemed', 'expired'] as const;
export type TransactionType = typeof TRANSACTION_TYPE_OPTIONS[number];