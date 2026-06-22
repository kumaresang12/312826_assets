export const SERVICE_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'rolled_back'] as const;
export type ServiceStatus = typeof SERVICE_STATUS_OPTIONS[number];
export const SOURCE_FRAMEWORK_OPTIONS = ['spring_boot', 'spring_framework', 'java_ee'] as const;
export type SourceFramework = typeof SOURCE_FRAMEWORK_OPTIONS[number];
export const SOURCE_DATABASE_OPTIONS = ['mongodb', 'cassandra', 'teradata', 'netezza', 'postgresql', 'mysql'] as const;
export type SourceDatabase = typeof SOURCE_DATABASE_OPTIONS[number];
export const TARGET_DATABASE_OPTIONS = ['postgresql', 'mongodb'] as const;
export type TargetDatabase = typeof TARGET_DATABASE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['queued', 'running', 'completed', 'failed', 'cancelled'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['api_migration', 'data_sync', 'schema_migration', 'contract_test', 'traffic_shift'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const HTTP_METHOD_OPTIONS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type HttpMethod = typeof HTTP_METHOD_OPTIONS[number];
export const PARITY_STATUS_OPTIONS = ['verified', 'mismatch', 'pending'] as const;
export type ParityStatus = typeof PARITY_STATUS_OPTIONS[number];
export interface ServiceResponse {
  id: string;
  name: string;
  description: string;
  source_framework: SourceFramework;
  java_repository_url: string;
  django_repository_url: string;
  source_database: SourceDatabase;
  target_database: TargetDatabase;
  status: ServiceStatus;
  progress_percent: number;
  owner_team: string;
  created_at: string;
  updated_at: string;
}
export interface ServiceCreate {
  name: string;
  description?: string;
  source_framework: SourceFramework;
  java_repository_url: string;
  django_repository_url?: string;
  source_database?: SourceDatabase;
  target_database?: TargetDatabase;
  owner_team?: string;
}
export interface ServiceUpdate {
  name?: string;
  description?: string;
  django_repository_url?: string;
  status?: ServiceStatus;
  progress_percent?: number;
  owner_team?: string;
}
export interface ServiceListParams {
  search?: string;
  status?: ServiceStatus;
  source_framework?: SourceFramework;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ServiceListResponse {
  items: ServiceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MigrationTaskResponse {
  id: string;
  task_number: string;
  service_id: string;
  service_name: string;
  name: string;
  description: string;
  task_type: TaskType;
  status: TaskStatus;
  configuration: Record<string, unknown>;
  priority: number;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface MigrationTaskCreate {
  service_id: string;
  name: string;
  description?: string;
  task_type: TaskType;
  configuration?: Record<string, unknown>;
  priority?: number;
}
export interface MigrationTaskUpdate {
  name?: string;
  description?: string;
  configuration?: Record<string, unknown>;
  priority?: number;
}
export interface MigrationTaskListParams {
  service_id?: string;
  status?: TaskStatus;
  task_type?: TaskType;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MigrationTaskListResponse {
  items: MigrationTaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ApiContractResponse {
  id: string;
  service_id: string;
  service_name: string;
  endpoint_path: string;
  http_method: HttpMethod;
  java_request_schema: Record<string, unknown>;
  java_response_schema: Record<string, unknown>;
  django_request_schema: Record<string, unknown>;
  django_response_schema: Record<string, unknown>;
  parity_status: ParityStatus;
  last_verified_at: string | null;
  verification_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApiContractCreate {
  service_id: string;
  endpoint_path: string;
  http_method: HttpMethod;
  java_request_schema?: Record<string, unknown>;
  java_response_schema?: Record<string, unknown>;
  django_request_schema?: Record<string, unknown>;
  django_response_schema?: Record<string, unknown>;
}
export interface ApiContractUpdate {
  endpoint_path?: string;
  http_method?: HttpMethod;
  java_request_schema?: Record<string, unknown>;
  java_response_schema?: Record<string, unknown>;
  django_request_schema?: Record<string, unknown>;
  django_response_schema?: Record<string, unknown>;
}
export interface ApiContractListParams {
  service_id?: string;
  parity_status?: ParityStatus;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApiContractListResponse {
  items: ApiContractResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_services: number;
  services_by_status: {
    pending: number;
    in_progress: number;
    migrated: number;
    rolled_back: number;
  };
  total_tasks: number;
  tasks_by_status: {
    queued: number;
    running: number;
    completed: number;
    failed: number;
    cancelled: number;
  };
  total_contracts: number;
  contracts_by_parity: {
    verified: number;
    mismatch: number;
    pending: number;
  };
  recent_tasks: MigrationTaskResponse[];
}
export interface HealthResponse {
  status: string;
  timestamp: string;
}