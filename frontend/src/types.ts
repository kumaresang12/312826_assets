export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface ProductResponse {
  id: string;
  name: string;
  description: string | null;
  price: number;
  status: ProductStatus;
  category_id: string;
  category_name: string;
  created_at: string;
  updated_at: string;
}

export const PRODUCT_STATUS_OPTIONS = ['active', 'inactive', 'discontinued'] as const;
export type ProductStatus = typeof PRODUCT_STATUS_OPTIONS[number];

export interface ProductCreateRequest {
  name: string;
  description?: string;
  price: number;
  status?: ProductStatus;
  category_id: string;
}

export interface ProductUpdateRequest {
  name: string;
  description?: string;
  price: number;
  status: ProductStatus;
  category_id: string;
}

export interface ProductPatchRequest {
  name?: string;
  description?: string;
  price?: number;
  status?: ProductStatus;
  category_id?: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string | null;
  product_count: number;
  created_at: string;
  updated_at: string;
}

export interface CategoryCreateRequest {
  name: string;
  description?: string;
}

export interface CategoryUpdateRequest {
  name: string;
  description?: string;
}

export interface InventoryResponse {
  product_id: string;
  product_name: string;
  quantity_in_stock: number;
  low_stock_threshold: number;
  is_low_stock: boolean;
  updated_at: string;
}

export interface InventoryUpdateRequest {
  quantity_in_stock: number;
  low_stock_threshold: number;
}

export interface ProductListParams {
  page?: number;
  page_size?: number;
  status?: ProductStatus;
  category_id?: string;
  search?: string;
  sort_by?: 'name' | 'price' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface ProductListResponse {
  data: ProductResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface InventoryListParams {
  low_stock_only?: boolean;
  product_id?: string;
}

export interface HealthResponse {
  status: string;
}

export const SORT_BY_OPTIONS = ['name', 'price', 'created_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];