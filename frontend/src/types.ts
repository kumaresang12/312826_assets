export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface HealthStatus {
  status: string;
}
export interface WorklistItem {
  id: string;
  client_name: string;
  project_name: string;
  step_name: string;
  task_name: string;
  status: 'review' | 'approval' | 'input_required' | 'completed';
}
export interface WorklistResponse {
  items: WorklistItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WorklistFilters {
  clients: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  statuses: string[];
}
export interface User {
  id: string;
  name: string;
  role: string;
  avatar_url?: string;
}
export interface WorklistListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: string[];
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}