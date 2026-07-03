export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  sku: string;
  price: number;
  category_id: string;
  status: 'active' | 'inactive' | 'draft';
  weight: number;
  dimensions: string;
  image_url: string;
  shopify_product_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductCreate {
  name: string;
  description?: string;
  sku: string;
  price: number;
  category_id: string;
  status: 'active' | 'inactive' | 'draft';
  weight?: number;
  dimensions?: string;
  image_url?: string;
}

export interface ProductUpdate {
  name?: string;
  description?: string;
  price?: number;
  category_id?: string;
  status?: 'active' | 'inactive' | 'draft';
  weight?: number;
  dimensions?: string;
  image_url?: string;
}

export const PRODUCT_STATUS_OPTIONS = ['active', 'inactive', 'draft'] as const;
export type ProductStatus = typeof PRODUCT_STATUS_OPTIONS[number];

export const PRODUCT_SORT_OPTIONS = ['name', 'price', 'created_at'] as const;
export type ProductSortBy = typeof PRODUCT_SORT_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof ORDER_OPTIONS[number];

export interface ProductListParams {
  search?: string;
  category_id?: string;
  status?: string[];
  sort_by?: ProductSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface ProductListResponse {
  data: Product[];
  meta: PaginationMeta;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategoryCreate {
  name: string;
  description?: string;
  parent_id?: string | null;
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  parent_id?: string | null;
}

export interface CategoryListResponse {
  data: Category[];
}

export interface Inventory {
  id: string;
  product_id: string;
  warehouse_id: string;
  quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
}

export interface InventoryUpdate {
  quantity: number;
  low_stock_threshold?: number;
}

export interface InventoryListParams {
  product_id?: string;
  warehouse_id?: string;
  low_stock?: boolean;
}

export interface InventoryListResponse {
  data: Inventory[];
}

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface WarehouseCreate {
  name: string;
  code: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  is_active?: boolean;
}

export interface WarehouseUpdate {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  is_active?: boolean;
}

export interface WarehouseListResponse {
  data: Warehouse[];
}

export interface SyncStatus {
  last_sync: string | null;
  sync_status: 'idle' | 'running' | 'error';
  next_scheduled_sync: string;
  products_synced: number;
  errors_count: number;
  last_error: string | null;
}

export const SYNC_STATUS_OPTIONS = ['idle', 'running', 'error'] as const;
export type SyncStatusType = typeof SYNC_STATUS_OPTIONS[number];

export interface TriggerSyncResponse {
  message: string;
}

export interface HealthResponse {
  status: string;
}