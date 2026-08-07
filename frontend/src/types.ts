export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  price: number;
  stock_quantity: number;
  category: ProductCategory;
  status: ProductStatus;
  created_at: string;
  updated_at: string;
}
export const PRODUCT_CATEGORY_OPTIONS = ['electronics', 'clothing', 'home', 'food', 'other'] as const;
export type ProductCategory = typeof PRODUCT_CATEGORY_OPTIONS[number];
export const PRODUCT_STATUS_OPTIONS = ['active', 'inactive', 'discontinued'] as const;
export type ProductStatus = typeof PRODUCT_STATUS_OPTIONS[number];
export interface ProductCreate {
  sku: string;
  name: string;
  description?: string | null;
  price: number;
  stock_quantity: number;
  category: ProductCategory;
  status?: ProductStatus;
}
export interface ProductUpdate {
  name?: string;
  description?: string | null;
  price?: number;
  stock_quantity?: number;
  category?: ProductCategory;
  status?: ProductStatus;
}
export interface ProductListParams {
  search?: string;
  category?: ProductCategory;
  status?: ProductStatus;
  sort_by?: 'name' | 'price' | 'stock_quantity' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProductListResponse {
  items: Product[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  shipping_address: string;
  status: OrderStatus;
  total_amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];
export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}
export interface OrderItemCreate {
  product_id: string;
  quantity: number;
}
export interface OrderCreate {
  customer_name: string;
  customer_email: string;
  shipping_address: string;
  notes?: string | null;
  items: OrderItemCreate[];
}
export interface OrderUpdate {
  customer_name?: string;
  customer_email?: string;
  shipping_address?: string;
  status?: OrderStatus;
  notes?: string | null;
}
export interface OrderWithItems {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  shipping_address: string;
  status: OrderStatus;
  total_amount: number;
  notes: string | null;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}
export interface OrderListParams {
  search?: string;
  status?: OrderStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'order_number' | 'customer_name' | 'total_amount' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface OrderListResponse {
  items: Order[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Shipment {
  id: string;
  order_id: string;
  tracking_number: string;
  carrier: ShipmentCarrier;
  status: ShipmentStatus;
  shipped_at: string | null;
  estimated_delivery: string | null;
  delivered_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export const SHIPMENT_CARRIER_OPTIONS = ['fedex', 'ups', 'dhl', 'usps'] as const;
export type ShipmentCarrier = typeof SHIPMENT_CARRIER_OPTIONS[number];
export const SHIPMENT_STATUS_OPTIONS = ['preparing', 'dispatched', 'in_transit', 'delivered', 'returned'] as const;
export type ShipmentStatus = typeof SHIPMENT_STATUS_OPTIONS[number];
export interface ShipmentCreate {
  order_id: string;
  carrier: ShipmentCarrier;
  estimated_delivery?: string | null;
  notes?: string | null;
}
export interface ShipmentUpdate {
  carrier?: ShipmentCarrier;
  status?: ShipmentStatus;
  shipped_at?: string | null;
  estimated_delivery?: string | null;
  delivered_at?: string | null;
  notes?: string | null;
}
export interface ShipmentListParams {
  search?: string;
  status?: ShipmentStatus;
  carrier?: ShipmentCarrier;
  sort_by?: 'tracking_number' | 'shipped_at' | 'estimated_delivery' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ShipmentListResponse {
  items: Shipment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}