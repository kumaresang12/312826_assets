export const CATEGORY_OPTIONS = ['electronics', 'clothing', 'home', 'sports', 'beauty'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
export type Size = typeof SIZE_OPTIONS[number];

export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['credit_card', 'paypal', 'bank_transfer'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const SORT_BY_OPTIONS = ['name', 'price', 'created_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ProductResponse {
  id: string;
  name: string;
  description: string;
  price: number;
  original_price: number | null;
  category: Category;
  image_url: string;
  images: string[];
  sizes: Size[];
  colors: string[];
  stock_quantity: number;
  is_featured: boolean;
  rating: number;
  review_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProductListResponse {
  items: ProductResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ProductListParams {
  search?: string;
  category?: Category;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  featured?: boolean;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface FeaturedProductsParams {
  limit?: number;
}

export interface FeaturedProductsResponse {
  items: ProductResponse[];
}

export interface BannerResponse {
  id: string;
  title: string;
  subtitle: string;
  image_url: string;
  link_url: string;
  is_active: boolean;
  display_order: number;
}

export interface BannersResponse {
  items: BannerResponse[];
}

export interface CartItemCreateRequest {
  session_id: string;
  product_id: string;
  quantity: number;
  selected_size: Size | null;
  selected_color: string | null;
}

export interface CartItemUpdateRequest {
  quantity: number;
}

export interface CartItemResponse {
  id: string;
  product_id: string;
  product_name: string;
  product_image: string;
  unit_price: number;
  quantity: number;
  selected_size: string | null;
  selected_color: string | null;
  subtotal: number;
}

export interface CartResponse {
  session_id: string;
  items: CartItemResponse[];
  item_count: number;
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
}

export interface AddressInput {
  full_name: string;
  street: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  phone: string | null;
}

export interface OrderCreateRequest {
  user_id: string;
  session_id: string;
  shipping_address: AddressInput;
  billing_address: AddressInput;
  payment_method: PaymentMethod;
  notes: string | null;
}

export interface OrderItemResponse {
  id: string;
  product_id: string;
  product_name: string;
  product_image: string;
  unit_price: number;
  quantity: number;
  selected_size: string | null;
  selected_color: string | null;
  subtotal: number;
}

export interface OrderResponse {
  id: string;
  order_number: string;
  user_id: string;
  status: OrderStatus;
  items: OrderItemResponse[];
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  shipping_address: AddressInput;
  billing_address: AddressInput;
  payment_method: PaymentMethod;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderListResponse {
  items: OrderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface OrderListParams {
  user_id: string;
  status?: OrderStatus;
  page?: number;
  page_size?: number;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  default_shipping_address: AddressInput | null;
  default_billing_address: AddressInput | null;
  created_at: string;
  updated_at: string;
}

export interface UserUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  default_shipping_address?: AddressInput | null;
  default_billing_address?: AddressInput | null;
}

export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  product_count: number;
}

export interface CategoriesResponse {
  items: CategoryResponse[];
}