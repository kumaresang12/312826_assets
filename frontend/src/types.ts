export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface UserRegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}
export interface UserLoginRequest {
  email: string;
  password: string;
}
export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: UserProfileResponse;
}
export const ROLE_OPTIONS = ['customer', 'admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export interface UserProfileResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  created_at: string;
  updated_at: string;
}
export interface UserProfileUpdateRequest {
  first_name?: string;
  last_name?: string;
  current_password?: string;
  new_password?: string;
}
export interface AddressCreateRequest {
  label?: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default?: boolean;
}
export interface AddressUpdateRequest {
  label?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  is_default?: boolean;
}
export interface AddressResponse {
  id: string;
  user_id: string;
  label: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}
export interface CategoryCreateRequest {
  name: string;
  slug: string;
  description?: string;
  parent_id?: string | null;
  image_url?: string;
}
export interface CategoryUpdateRequest {
  name?: string;
  slug?: string;
  description?: string;
  parent_id?: string | null;
  image_url?: string;
}
export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parent_id: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}
export interface ProductCreateRequest {
  name: string;
  slug: string;
  description?: string;
  specifications?: Record<string, string>;
  price: number;
  compare_at_price?: number | null;
  category_id: string;
  stock_quantity?: number;
  sku?: string;
  images?: string[];
  is_active?: boolean;
}
export interface ProductUpdateRequest {
  name?: string;
  slug?: string;
  description?: string;
  specifications?: Record<string, string>;
  price?: number;
  compare_at_price?: number | null;
  category_id?: string;
  stock_quantity?: number;
  sku?: string;
  images?: string[];
  is_active?: boolean;
}
export interface ProductResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  specifications: Record<string, string> | null;
  price: number;
  compare_at_price: number | null;
  category_id: string;
  category_name: string;
  stock_quantity: number;
  sku: string | null;
  images: string[];
  rating: number;
  review_count: number;
  is_active: boolean;
  seller_id: string | null;
  created_at: string;
  updated_at: string;
}
export const SORT_BY_OPTIONS = ['price', 'rating', 'created_at', 'name'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface ProductListParams {
  search?: string;
  category_id?: string;
  min_price?: number;
  max_price?: number;
  min_rating?: number;
  in_stock?: boolean;
  sort_by?: SortBy;
  order?: Order;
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
export interface CartItemAddRequest {
  product_id: string;
  quantity: number;
}
export interface CartItemUpdateRequest {
  quantity: number;
}
export interface CartItemResponse {
  id: string;
  product_id: string;
  product_name: string;
  product_image: string | null;
  unit_price: number;
  quantity: number;
  subtotal: number;
  stock_available: number;
}
export interface CartResponse {
  id: string;
  items: CartItemResponse[];
  item_count: number;
  subtotal: number;
  tax_estimate: number;
  shipping_estimate: number;
  total: number;
}
export interface CheckoutSessionRequest {
  shipping_address_id: string;
  billing_address_id?: string | null;
  email?: string;
}
export interface CheckoutSessionResponse {
  session_id: string;
  checkout_url: string;
  order_id: string;
}
export interface OrderItemResponse {
  id: string;
  product_id: string;
  product_name: string;
  product_image: string | null;
  sku: string | null;
  unit_price: number;
  quantity: number;
  subtotal: number;
}
export const ORDER_STATUS_OPTIONS = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];
export interface OrderResponse {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_email: string;
  status: OrderStatus;
  items: OrderItemResponse[];
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  total_amount: number;
  shipping_address: AddressResponse;
  billing_address: AddressResponse | null;
  tracking_number: string | null;
  stripe_session_id: string | null;
  paid_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface OrderListParams {
  status?: OrderStatus;
  search?: string;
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
export interface OrderUpdateRequest {
  status?: OrderStatus;
  tracking_number?: string;
}