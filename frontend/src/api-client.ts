import type { 
  TokenResponse, 
  AuthorResponse,
  AuthorDetailResponse,
  AuthorListResponse,
  AuthorListParams,
  CreateAuthorRequest,
  UpdateAuthorRequest,
  BookResponse,
  BookDetailResponse,
  BookListResponse,
  BookListParams,
  CreateBookRequest,
  UpdateBookRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_admin(credentials: { username: string; password: string }): Promise<TokenResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function refresh_token(data: { refresh_token: string }): Promise<TokenResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout_admin(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_authors(params: AuthorListParams = {}): Promise<AuthorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/authors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_author(data: CreateAuthorRequest): Promise<AuthorResponse> {
  const res = await fetch(`${BASE}/api/v1/authors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_author(id: string): Promise<AuthorDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/authors/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_author(id: string, data: UpdateAuthorRequest): Promise<AuthorResponse> {
  const res = await fetch(`${BASE}/api/v1/authors/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_author(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/authors/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_books(params: BookListParams = {}): Promise<BookListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/books?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_book(data: CreateBookRequest): Promise<BookResponse> {
  const res = await fetch(`${BASE}/api/v1/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_book(id: string): Promise<BookDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/books/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_book(id: string, data: UpdateBookRequest): Promise<BookResponse> {
  const res = await fetch(`${BASE}/api/v1/books/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_book(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/books/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}