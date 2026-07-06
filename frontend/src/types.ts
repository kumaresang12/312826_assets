export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface ProductRequest {
  name: string;
  description?: string;
  price: number;
  category: string;
  sku?: string;
  status?: ProductStatus;
  seller_id: string;
  inventory_quantity?: number;
}

export interface ProductResponse {
  id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  sku?: string;
  status: ProductStatus;
  seller_id: string;
  inventory_quantity: number;
  created_at: string;
  updated_at: string;
}

export const PRODUCT_STATUS_OPTIONS = ['active', 'inactive', 'draft'] as const;
export type ProductStatus = typeof PRODUCT_STATUS_OPTIONS[number];

export interface SellerRequest {
  business_name: string;
  contact_email: string;
  contact_phone?: string;
  business_type: BusinessType;
  tax_id?: string;
  address?: string;
  commission_rate?: number;
  status?: SellerStatus;
}

export interface SellerResponse {
  id: string;
  business_name: string;
  contact_email: string;
  contact_phone?: string;
  business_type: BusinessType;
  tax_id?: string;
  address?: string;
  commission_rate: number;
  status: SellerStatus;
  verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
}

export const BUSINESS_TYPE_OPTIONS = ['individual', 'corporation', 'llc', 'partnership'] as const;
export type BusinessType = typeof BUSINESS_TYPE_OPTIONS[number];

export const SELLER_STATUS_OPTIONS = ['active', 'pending', 'suspended'] as const;
export type SellerStatus = typeof SELLER_STATUS_OPTIONS[number];

export const VERIFICATION_STATUS_OPTIONS = ['verified', 'pending', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];

export interface OrderItem {
  product_id: string;
  quantity: number;
  unit_price: number;
}

export interface OrderRequest {
  customer_email: string;
  customer_name?: string;
  customer_phone?: string;
  shipping_address?: string;
  fulfillment_type: FulfillmentType;
  store_id?: string;
  items: OrderItem[];
}

export interface OrderUpdateRequest {
  status?: OrderStatus;
  tracking_number?: string;
  notes?: string;
}

export interface OrderResponse {
  id: string;
  order_number: string;
  customer_email: string;
  customer_name?: string;
  customer_phone?: string;
  shipping_address?: string;
  fulfillment_type: FulfillmentType;
  store_id?: string;
  status: OrderStatus;
  total_amount: number;
  tracking_number?: string;
  notes?: string;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}

export const FULFILLMENT_TYPE_OPTIONS = ['bopis', 'ship_from_store', 'standard', 'express'] as const;
export type FulfillmentType = typeof FULFILLMENT_TYPE_OPTIONS[number];

export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export interface StoreRequest {
  name: string;
  address: string;
  city?: string;
  state?: string;
  zip_code?: string;
  phone?: string;
  manager_email: string;
  bopis_enabled?: boolean;
  ship_from_store_enabled?: boolean;
  status?: StoreStatus;
}

export interface StoreResponse {
  id: string;
  store_code: string;
  name: string;
  address: string;
  city?: string;
  state?: string;
  zip_code?: string;
  phone?: string;
  manager_email: string;
  bopis_enabled: boolean;
  ship_from_store_enabled: boolean;
  status: StoreStatus;
  created_at: string;
  updated_at: string;
}

export const STORE_STATUS_OPTIONS = ['active', 'inactive', 'maintenance'] as const;
export type StoreStatus = typeof STORE_STATUS_OPTIONS[number];

export interface ProductListParams {
  search?: string;
  category?: string;
  status?: ProductStatus;
  seller_id?: string;
  page?: number;
  page_size?: number;
}

export interface ProductListResponse {
  items: ProductResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface SellerListParams {
  search?: string;
  status?: SellerStatus;
  verification_status?: VerificationStatus;
  page?: number;
  page_size?: number;
}

export interface SellerListResponse {
  items: SellerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface OrderListParams {
  search?: string;
  status?: OrderStatus;
  fulfillment_type?: FulfillmentType;
  customer_id?: string;
  page?: number;
  page_size?: number;
}

export interface OrderListResponse {
  items: OrderResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface StoreListParams {
  search?: string;
  status?: StoreStatus;
  bopis_enabled?: boolean;
  page?: number;
  page_size?: number;
}

export interface StoreListResponse {
  items: StoreResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface HealthResponse {
  status: string;
}