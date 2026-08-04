export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: 'admin' | 'agent' | 'employee';
  is_active: boolean;
  last_login: string | null;
  created_at: string;
}

export interface AuthResponse {
  user: UserResponse;
  token: string;
}

export interface DashboardStats {
  total_requests: number;
  open_requests: number;
  overdue_requests: number;
  resolved_today: number;
  avg_resolution_time?: number;
  sla_compliance?: number;
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  request_count?: number;
  created_at: string;
}

export interface AttachmentResponse {
  id: string;
  filename: string;
  file_size: number;
  content_type: string;
  download_url?: string;
  uploaded_by: UserResponse;
  created_at: string;
}

export interface RequestResponse {
  id: string;
  request_number: string;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  category: CategoryResponse;
  requester: UserResponse;
  assigned_to: UserResponse | null;
  due_date: string | null;
  resolved_at: string | null;
  sla_status: 'on_time' | 'at_risk' | 'overdue';
  attachments: AttachmentResponse[];
  created_at: string;
  updated_at: string;
}

export interface RequestList {
  items: RequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CommentResponse {
  id: string;
  content: string;
  visibility: 'public' | 'internal';
  author: UserResponse;
  created_at: string;
}

export interface SLAPolicyResponse {
  id: string;
  name: string;
  category: CategoryResponse;
  priority: 'low' | 'medium' | 'high' | 'critical';
  response_time_hours: number;
  resolution_time_hours: number;
  is_active: boolean;
  created_at: string;
}

export interface ReportData {
  summary: {
    total_requests?: number;
    resolved_requests?: number;
    avg_resolution_time?: number;
    sla_compliance?: number;
  };
  trends: {
    date?: string;
    requests_created?: number;
    requests_resolved?: number;
  }[];
  by_category?: {
    category_name?: string;
    request_count?: number;
  }[];
}

export interface CreateRequestRequest {
  title: string;
  description: string;
  category_id: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  due_date?: string | null;
}

export interface UpdateRequestRequest {
  title?: string;
  description?: string;
  status?: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  assigned_to?: string | null;
  due_date?: string | null;
}

export interface CreateCommentRequest {
  content: string;
  visibility: 'public' | 'internal';
}

export interface CreateCategoryRequest {
  name: string;
  description: string;
  is_active?: boolean;
}

export interface UpdateCategoryRequest {
  name?: string;
  description?: string;
  is_active?: boolean;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'agent' | 'employee';
  is_active?: boolean;
}

export interface UpdateUserRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: 'admin' | 'agent' | 'employee';
  is_active?: boolean;
}

export interface CreateSLAPolicyRequest {
  name: string;
  category_id: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  response_time_hours: number;
  resolution_time_hours: number;
  is_active?: boolean;
}

export interface UpdateSLAPolicyRequest {
  name?: string;
  response_time_hours?: number;
  resolution_time_hours?: number;
  is_active?: boolean;
}

export interface RequestListParams {
  status?: string[];
  priority?: string[];
  category_id?: string;
  assigned_to?: string;
  search?: string;
  page?: number;
  page_size?: number;
  sort_by?: string;
  order?: string;
}

export interface UserListParams {
  role?: string;
  search?: string;
}

export interface ReportParams {
  start_date?: string;
  end_date?: string;
  group_by?: string;
  category_id?: string;
}

export const STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const ROLE_OPTIONS = ['admin', 'agent', 'employee'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const VISIBILITY_OPTIONS = ['public', 'internal'] as const;
export type Visibility = typeof VISIBILITY_OPTIONS[number];