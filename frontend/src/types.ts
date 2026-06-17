export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'failed', 'rollback'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const TARGET_ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type TargetEnvironment = typeof TARGET_ENVIRONMENT_OPTIONS[number];
export const WAVE_STATUS_OPTIONS = ['planned', 'active', 'completed', 'cancelled'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['queued', 'running', 'completed', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  owner: string;
  target_environment: TargetEnvironment;
  status: ApplicationStatus;
  priority: number;
  wave_id: string | null;
  wave_name: string | null;
  dependencies: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  owner: string;
  target_environment: TargetEnvironment;
  priority?: number;
  wave_id?: string | null;
  dependencies?: string | null;
  notes?: string | null;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  owner?: string;
  target_environment?: TargetEnvironment;
  status?: ApplicationStatus;
  priority?: number;
  wave_id?: string | null;
  dependencies?: string | null;
  notes?: string | null;
}
export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  wave_id?: string;
  environment?: TargetEnvironment;
  sort_by?: 'name' | 'status' | 'created_at' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WaveResponse {
  id: string;
  name: string;
  description: string | null;
  sequence_order: number;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  application_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  name: string;
  description?: string | null;
  sequence_order: number;
  start_date: string;
  end_date: string;
}
export interface WaveUpdate {
  name?: string;
  description?: string | null;
  sequence_order?: number;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
}
export interface WaveListParams {
  search?: string;
  status?: WaveStatus;
  sort_by?: 'name' | 'sequence_order' | 'start_date' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ExecutionResponse {
  id: string;
  execution_number: string;
  application_id: string;
  application_name: string;
  wave_id: string | null;
  wave_name: string | null;
  status: ExecutionStatus;
  started_at: string | null;
  completed_at: string | null;
  duration_minutes: number | null;
  error_message: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExecutionCreate {
  application_id: string;
  wave_id?: string | null;
  notes?: string | null;
}
export interface ExecutionUpdate {
  status?: ExecutionStatus;
  error_message?: string | null;
  notes?: string | null;
}
export interface ExecutionListParams {
  application_id?: string;
  wave_id?: string;
  status?: ExecutionStatus;
  sort_by?: 'started_at' | 'completed_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ExecutionListResponse {
  items: ExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ApplicationsByStatus {
  pending: number;
  in_progress: number;
  migrated: number;
  failed: number;
  rollback: number;
}
export interface DashboardSummary {
  total_applications: number;
  applications_by_status: ApplicationsByStatus;
  total_waves: number;
  active_waves: number;
  recent_executions: ExecutionResponse[];
}