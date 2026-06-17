export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'migrated', 'failed', 'rolled_back'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];
export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'cancelled'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'success', 'failed', 'rolled_back'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  environment: Environment;
  status: ApplicationStatus;
  wave_id: string | null;
  wave_name: string | null;
  owner: string | null;
  source_infrastructure: string | null;
  target_infrastructure: string | null;
  scheduled_date: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  environment: Environment;
  wave_id?: string | null;
  owner?: string;
  source_infrastructure?: string;
  target_infrastructure?: string;
  scheduled_date?: string | null;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  environment?: Environment;
  status?: ApplicationStatus;
  wave_id?: string | null;
  owner?: string;
  source_infrastructure?: string;
  target_infrastructure?: string;
  scheduled_date?: string | null;
}
export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  wave_id?: string;
  environment?: Environment;
  sort_by?: 'name' | 'status' | 'created_at' | 'scheduled_date';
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
  sequence_number: number;
  status: WaveStatus;
  start_date: string | null;
  end_date: string | null;
  application_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  name: string;
  description?: string;
  sequence_number: number;
  start_date?: string | null;
  end_date?: string | null;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  sequence_number?: number;
  status?: WaveStatus;
  start_date?: string | null;
  end_date?: string | null;
}
export interface WaveListParams {
  search?: string;
  status?: WaveStatus;
  sort_by?: 'name' | 'sequence_number' | 'start_date' | 'created_at';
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
  notes: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExecutionCreate {
  application_id: string;
  notes?: string;
}
export interface ExecutionUpdate {
  status?: ExecutionStatus;
  notes?: string;
  error_message?: string | null;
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
export interface DashboardSummary {
  total_applications: number;
  migrated_applications: number;
  in_progress_applications: number;
  failed_applications: number;
  not_started_applications: number;
  total_waves: number;
  active_waves: number;
  completed_waves: number;
  recent_executions: ExecutionResponse[];
}