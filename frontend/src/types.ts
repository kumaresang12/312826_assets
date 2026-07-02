export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface FilterCounts {
  all: number;
  created_by_me: number;
  assigned_to_me: number;
}

export interface UserSummary {
  id: string;
  name: string;
  initials: string;
  avatar_url: string | null;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  initials: string;
  avatar_url: string | null;
  created_at: string;
}

export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}

export const PROJECT_STATUS_OPTIONS = ['active', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client: ClientResponse;
  status: ProjectStatus;
  is_shared: boolean;
  is_favorite: boolean;
  created_by: UserSummary;
  assigned_users: UserSummary[];
  assigned_users_count: number;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
  filter_counts: FilterCounts;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  client_id: string;
  assigned_user_ids?: string[];
}

export interface ArchiveSuccessResponse {
  message: string;
  project: ProjectResponse;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export const FILTER_OPTIONS = ['all', 'created_by_me', 'assigned_to_me'] as const;
export type FilterOption = typeof FILTER_OPTIONS[number];

export interface ProjectListParams {
  search?: string;
  filter?: FilterOption;
  sort_by?: 'name' | 'created_at' | 'client_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ClientListParams {
  search?: string;
  page?: number;
  page_size?: number;
}