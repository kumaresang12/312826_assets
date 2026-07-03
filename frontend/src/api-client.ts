import type { PostResponse, PostCreate, PostUpdate, PostListParams, PostListResponse, UserResponse, UserCreate, UserUpdate, UserListParams, UserListResponse, TagResponse, TagCreate, TagUpdate, TagListParams, TagListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_posts(params: PostListParams = {}): Promise<PostListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/posts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_post(data: PostCreate): Promise<PostResponse> {
  const res = await fetch(`${BASE}/api/v1/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_post(post_id: string): Promise<PostResponse> {
  const res = await fetch(`${BASE}/api/v1/posts/${post_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_post(post_id: string, data: PostUpdate): Promise<PostResponse> {
  const res = await fetch(`${BASE}/api/v1/posts/${post_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_post(post_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/posts/${post_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function increment_post_view(post_id: string): Promise<{ view_count: number }> {
  const res = await fetch(`${BASE}/api/v1/posts/${post_id}/increment-view`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_post_by_slug(slug: string): Promise<PostResponse> {
  const res = await fetch(`${BASE}/api/v1/posts/slug/${slug}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreate): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(user_id: string, data: UserUpdate): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_tags(params: TagListParams = {}): Promise<TagListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/tags?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_tag(data: TagCreate): Promise<TagResponse> {
  const res = await fetch(`${BASE}/api/v1/tags`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_tag(tag_id: string): Promise<TagResponse> {
  const res = await fetch(`${BASE}/api/v1/tags/${tag_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_tag(tag_id: string, data: TagUpdate): Promise<TagResponse> {
  const res = await fetch(`${BASE}/api/v1/tags/${tag_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_tag(tag_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tags/${tag_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(author_id: string): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?author_id=${author_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}