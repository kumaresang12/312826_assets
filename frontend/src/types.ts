export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface CreateAuthorRequest {
  name: string;
  email: string;
  nationality: string;
  biography?: string | null;
  birth_date?: string | null;
  is_active?: boolean;
}

export interface UpdateAuthorRequest {
  name?: string;
  email?: string;
  nationality?: string;
  biography?: string | null;
  birth_date?: string | null;
  is_active?: boolean;
}

export interface AuthorResponse {
  id: string;
  name: string;
  email: string;
  nationality: string;
  biography: string | null;
  birth_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookResponse {
  id: string;
  title: string;
  isbn: string;
  author_id: string;
  publication_date: string | null;
  pages: number | null;
  genre: 'fiction' | 'non-fiction' | 'mystery' | 'romance' | 'sci-fi' | 'fantasy' | 'biography' | 'history' | 'science' | 'other';
  description: string | null;
  language: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthorDetailResponse {
  id: string;
  name: string;
  email: string;
  nationality: string;
  biography: string | null;
  birth_date: string | null;
  is_active: boolean;
  book: BookResponse | null;
  created_at: string;
  updated_at: string;
}

export interface BookDetailResponse {
  id: string;
  title: string;
  isbn: string;
  author_id: string;
  publication_date: string | null;
  pages: number | null;
  genre: 'fiction' | 'non-fiction' | 'mystery' | 'romance' | 'sci-fi' | 'fantasy' | 'biography' | 'history' | 'science' | 'other';
  description: string | null;
  language: string;
  is_published: boolean;
  author: AuthorResponse;
  created_at: string;
  updated_at: string;
}

export interface AuthorListResponse {
  items: AuthorResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface BookListResponse {
  items: BookResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CreateBookRequest {
  title: string;
  isbn: string;
  author_id: string;
  genre: 'fiction' | 'non-fiction' | 'mystery' | 'romance' | 'sci-fi' | 'fantasy' | 'biography' | 'history' | 'science' | 'other';
  language: string;
  publication_date?: string | null;
  pages?: number | null;
  description?: string | null;
  is_published?: boolean;
}

export interface UpdateBookRequest {
  title?: string;
  isbn?: string;
  publication_date?: string | null;
  pages?: number | null;
  genre?: 'fiction' | 'non-fiction' | 'mystery' | 'romance' | 'sci-fi' | 'fantasy' | 'biography' | 'history' | 'science' | 'other';
  description?: string | null;
  language?: string;
  is_published?: boolean;
}

export interface AuthorListParams {
  page?: number;
  page_size?: number;
  search?: string;
  nationality?: string;
  is_active?: boolean;
  sort_by?: 'name' | 'birth_date' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface BookListParams {
  page?: number;
  page_size?: number;
  search?: string;
  genre?: 'fiction' | 'non-fiction' | 'mystery' | 'romance' | 'sci-fi' | 'fantasy' | 'biography' | 'history' | 'science' | 'other';
  language?: string;
  is_published?: boolean;
  sort_by?: 'title' | 'publication_date' | 'pages' | 'created_at';
  order?: 'asc' | 'desc';
}

export const GENRE_OPTIONS = ['fiction', 'non-fiction', 'mystery', 'romance', 'sci-fi', 'fantasy', 'biography', 'history', 'science', 'other'] as const;
export type Genre = typeof GENRE_OPTIONS[number];

export const SORT_BY_AUTHOR_OPTIONS = ['name', 'birth_date', 'created_at'] as const;
export type SortByAuthor = typeof SORT_BY_AUTHOR_OPTIONS[number];

export const SORT_BY_BOOK_OPTIONS = ['title', 'publication_date', 'pages', 'created_at'] as const;
export type SortByBook = typeof SORT_BY_BOOK_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];