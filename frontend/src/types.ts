export const POST_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type PostStatus = typeof POST_STATUS_OPTIONS[number];
export const POST_VISIBILITY_OPTIONS = ['public', 'private'] as const;
export type PostVisibility = typeof POST_VISIBILITY_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['reader', 'author', 'admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const POST_SORT_OPTIONS = ['created_at', 'published_at', 'title', 'view_count'] as const;
export type PostSortBy = typeof POST_SORT_OPTIONS[number];
export const USER_SORT_OPTIONS = ['created_at', 'name', 'email'] as const;
export type UserSortBy = typeof USER_SORT_OPTIONS[number];
export const TAG_SORT_OPTIONS = ['name', 'post_count', 'created_at'] as const;
export type TagSortBy = typeof TAG_SORT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface TagResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  post_count: number;
  created_at: string;
  updated_at: string;
}
export interface UserResponse {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  bio: string | null;
  role: UserRole;
  post_count: number;
  created_at: string;
  updated_at: string;
}
export interface PostResponse {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content_mdx: string;
  featured_image_url: string | null;
  status: PostStatus;
  visibility: PostVisibility;
  view_count: number;
  author_id: string;
  author: UserResponse;
  tags: TagResponse[];
  meta_title: string | null;
  meta_description: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface PostCreate {
  title: string;
  slug: string;
  excerpt?: string | null;
  content_mdx: string;
  featured_image_url?: string | null;
  status?: PostStatus;
  visibility?: PostVisibility;
  author_id: string;
  tag_ids?: string[];
  meta_title?: string | null;
  meta_description?: string | null;
}
export interface PostUpdate {
  title?: string;
  slug?: string;
  excerpt?: string | null;
  content_mdx?: string;
  featured_image_url?: string | null;
  status?: PostStatus;
  visibility?: PostVisibility;
  tag_ids?: string[];
  meta_title?: string | null;
  meta_description?: string | null;
}
export interface UserCreate {
  email: string;
  name: string;
  avatar_url?: string | null;
  bio?: string | null;
  role?: UserRole;
}
export interface UserUpdate {
  name?: string;
  avatar_url?: string | null;
  bio?: string | null;
  role?: UserRole;
}
export interface TagCreate {
  name: string;
  slug: string;
  description?: string | null;
}
export interface TagUpdate {
  name?: string;
  slug?: string;
  description?: string | null;
}
export interface DashboardStats {
  total_posts: number;
  published_posts: number;
  draft_posts: number;
  total_views: number;
  recent_posts: PostResponse[];
}
export interface PostListParams {
  search?: string;
  status?: PostStatus;
  visibility?: PostVisibility;
  author_id?: string;
  tag?: string;
  sort_by?: PostSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface PostListResponse {
  items: PostResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  sort_by?: UserSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TagListParams {
  search?: string;
  sort_by?: TagSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface TagListResponse {
  items: TagResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}