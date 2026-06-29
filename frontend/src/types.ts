export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  product_count: number;
  created_at: string;
  updated_at: string;
}
export interface CategoryListResponse {
  items: CategoryResponse[];
  total: number;
}
export interface ProductListResponse {
  id: string;
  sku: string;
  name: string;
  slug: string;
  short_description: string | null;
  price: number;
  sale_price: number | null;
  currency: string;
  primary_image_url: string | null;
  category_id: string;
  category_name: string;
  average_rating: number | null;
  review_count: number;
  stock_quantity: number;
  is_in_stock: boolean;
  created_at: string;
}
export interface ProductPaginatedResponse {
  items: ProductListResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProductImageResponse {
  id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
}
export const VARIANT_TYPE_OPTIONS = ['size', 'color', 'material', 'style'] as const;
export type VariantType = typeof VARIANT_TYPE_OPTIONS[number];
export interface ProductVariantResponse {
  id: string;
  sku: string;
  name: string;
  variant_type: VariantType;
  variant_value: string;
  price_adjustment: number;
  stock_quantity: number;
  is_available: boolean;
}
export interface ProductDetailResponse {
  id: string;
  sku: string;
  name: string;
  slug: string;
  short_description: string | null;
  full_description: string | null;
  price: number;
  sale_price: number | null;
  currency: string;
  category_id: string;
  category_name: string;
  average_rating: number | null;
  review_count: number;
  stock_quantity: number;
  is_in_stock: boolean;
  images: ProductImageResponse[];
  variants: ProductVariantResponse[];
  specifications: Record<string, string> | null;
  created_at: string;
  updated_at: string;
}
export interface ReviewResponse {
  id: string;
  product_id: string;
  reviewer_name: string;
  reviewer_email: string;
  rating: number;
  title: string | null;
  comment: string;
  helpful_count: number;
  is_verified_purchase: boolean;
  created_at: string;
}
export interface ReviewPaginatedResponse {
  items: ReviewResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ReviewCreateRequest {
  reviewer_name: string;
  reviewer_email: string;
  rating: number;
  title?: string;
  comment: string;
}
export interface ProductListParams {
  search?: string;
  category_id?: string;
  min_price?: number;
  max_price?: number;
  min_rating?: number;
  in_stock?: boolean;
  sort_by?: 'name' | 'price' | 'average_rating' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ReviewListParams {
  sort_by?: 'created_at' | 'rating' | 'helpful_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RelatedProductsResponse {
  items: ProductListResponse[];
}