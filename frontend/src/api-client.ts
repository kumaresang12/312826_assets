import type {
  CategoryListResponse,
  CategoryResponse,
  ProductPaginatedResponse,
  ProductDetailResponse,
  ProductListParams,
  ReviewPaginatedResponse,
  ReviewListParams,
  ReviewResponse,
  ReviewCreateRequest,
  RelatedProductsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_categories(): Promise<CategoryListResponse> {
  const res = await fetch(`${BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_category(category_id: string): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${category_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_products(params: ProductListParams = {}): Promise<ProductPaginatedResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/products?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_product(product_id: string): Promise<ProductDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/products/${product_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_related_products(product_id: string, limit?: number): Promise<RelatedProductsResponse> {
  const q = new URLSearchParams();
  if (limit !== undefined) q.set('limit', String(limit));
  const res = await fetch(`${BASE}/api/v1/products/${product_id}/related?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_product_reviews(product_id: string, params: ReviewListParams = {}): Promise<ReviewPaginatedResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/products/${product_id}/reviews?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_review(product_id: string, data: ReviewCreateRequest): Promise<ReviewResponse> {
  const res = await fetch(`${BASE}/api/v1/products/${product_id}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_review_helpful(review_id: string): Promise<ReviewResponse> {
  const res = await fetch(`${BASE}/api/v1/reviews/${review_id}/helpful`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}