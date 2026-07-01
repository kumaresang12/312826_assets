export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const DOCUMENT_CATEGORY_OPTIONS = ['user_guide', 'product_walkthrough', 'training'] as const;
export type DocumentCategory = typeof DOCUMENT_CATEGORY_OPTIONS[number];

export const DOCUMENT_FILE_TYPE_OPTIONS = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'video', 'html'] as const;
export type DocumentFileType = typeof DOCUMENT_FILE_TYPE_OPTIONS[number];

export const DOCUMENT_SORT_BY_OPTIONS = ['title', 'published_date', 'created_at'] as const;
export type DocumentSortBy = typeof DOCUMENT_SORT_BY_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export interface DocumentResponse {
  id: string;
  title: string;
  description: string | null;
  category: DocumentCategory;
  file_url: string;
  file_type: DocumentFileType;
  file_size_bytes: number | null;
  published_date: string | null;
  is_active: boolean;
  view_count: number;
  download_count: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
  pagination: PaginationMeta;
}

export interface DocumentListParams {
  category?: DocumentCategory;
  search?: string;
  sort_by?: DocumentSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface DocumentCreateRequest {
  title: string;
  description?: string | null;
  category: DocumentCategory;
  file_url: string;
  file_type?: DocumentFileType;
  file_size_bytes?: number | null;
  published_date?: string;
  is_active?: boolean;
}

export interface DocumentUpdateRequest {
  title?: string;
  description?: string | null;
  category?: DocumentCategory;
  file_url?: string;
  file_type?: DocumentFileType;
  file_size_bytes?: number | null;
  published_date?: string;
  is_active?: boolean;
}

export interface DocumentDownloadResponse {
  download_url: string;
  filename: string;
  file_type: DocumentFileType;
}

export interface DocumentViewResponse {
  view_url: string;
  file_type: DocumentFileType;
}

export const FAQ_CATEGORY_OPTIONS = ['general', 'construct', 'projects', 'prompts', 'agents'] as const;
export type FAQCategory = typeof FAQ_CATEGORY_OPTIONS[number];

export const FAQ_SORT_BY_OPTIONS = ['question', 'display_order', 'created_at'] as const;
export type FAQSortBy = typeof FAQ_SORT_BY_OPTIONS[number];

export interface FAQResponse {
  id: string;
  question: string;
  answer: string;
  category: FAQCategory;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FAQListResponse {
  items: FAQResponse[];
  pagination: PaginationMeta;
}

export interface FAQListParams {
  category?: FAQCategory;
  search?: string;
  sort_by?: FAQSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface FAQCreateRequest {
  question: string;
  answer: string;
  category: FAQCategory;
  display_order?: number;
  is_active?: boolean;
}

export interface FAQUpdateRequest {
  question?: string;
  answer?: string;
  category?: FAQCategory;
  display_order?: number;
  is_active?: boolean;
}

export interface FAQCategoryResponse {
  category: FAQCategory;
  label: string;
  faq_count: number;
}

export interface FAQCategoryListResponse {
  categories: FAQCategoryResponse[];
}

export const NOTIFICATION_TYPE_OPTIONS = ['info', 'success', 'warning', 'error'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  link_url: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
}

export interface SupportContactsResponse {
  email: string;
  message: string;
  phone: string | null;
  hours: string | null;
}

export interface GlobalSearchResponse {
  documents: DocumentResponse[];
  faqs: FAQResponse[];
  total_results: number;
}

export const SEARCH_TYPE_OPTIONS = ['all', 'documents', 'faqs'] as const;
export type SearchType = typeof SEARCH_TYPE_OPTIONS[number];