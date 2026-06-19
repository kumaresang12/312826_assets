export const MIGRATION_PATTERN_OPTIONS = ['rehost', 'replatform', 'refactor'] as const;
export type MigrationPattern = typeof MIGRATION_PATTERN_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed', 'rollback'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const CRITICALITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Criticality = typeof CRITICALITY_OPTIONS[number];
export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'on_hold'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['scheduled', 'running', 'paused', 'completed', 'failed', 'rolled_back'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export interface Application {
  id: string;
  app_code: string;
  name: string;
  description: string;
  migration_pattern: MigrationPattern;
  status: ApplicationStatus;
  criticality: Criticality;
  current_infrastructure: string;
  target_infrastructure: string;
  estimated_downtime_minutes: number;
  actual_downtime_minutes: number | null;
  dependencies: string | null;
  wave_id: string | null;
  wave_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  migration_pattern: MigrationPattern;
  criticality: Criticality;
  current_infrastructure: string;
  target_infrastructure: string;
  estimated_downtime_minutes?: number;
  dependencies?: string | null;
  wave_id?: string | null;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  migration_pattern?: MigrationPattern;
  status?: ApplicationStatus;
  criticality?: Criticality;
  current_infrastructure?: string;
  target_infrastructure?: string;
  estimated_downtime_minutes?: number;
  actual_downtime_minutes?: number | null;
  dependencies?: string | null;
  wave_id?: string | null;
}
export interface ApplicationListParams {
  search?: string;
  migration_pattern?: MigrationPattern;
  status?: ApplicationStatus;
  wave_id?: string;
  criticality?: Criticality;
  sort_by?: 'name' | 'created_at' | 'criticality' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: Application[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Wave {
  id: string;
  wave_number: number;
  name: string;
  description: string;
  status: WaveStatus;
  start_date: string;
  end_date: string;
  total_applications: number;
  completed_applications: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  wave_number: number;
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  status?: WaveStatus;
  start_date?: string;
  end_date?: string;
}
export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: 'wave_number' | 'start_date' | 'created_at';
  order?: 'asc' | 'desc';
}
export interface WaveListResponse {
  items: Wave[];
  total: number;
}
export interface Execution {
  id: string;
  execution_number: string;
  application_id: string;
  application_name: string;
  wave_id: string | null;
  wave_name: string | null;
  status: ExecutionStatus;
  scheduled_start: string;
  actual_start: string | null;
  actual_end: string | null;
  downtime_minutes: number | null;
  rollback_performed: boolean;
  validation_passed: boolean | null;
  notes: string | null;
  configuration_doc_url: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExecutionCreate {
  application_id: string;
  wave_id?: string | null;
  scheduled_start: string;
  notes?: string | null;
}
export interface ExecutionUpdate {
  status?: ExecutionStatus;
  scheduled_start?: string;
  actual_start?: string | null;
  actual_end?: string | null;
  downtime_minutes?: number | null;
  rollback_performed?: boolean;
  validation_passed?: boolean | null;
  notes?: string | null;
  configuration_doc_url?: string | null;
}
export interface ExecutionListParams {
  application_id?: string;
  wave_id?: string;
  status?: ExecutionStatus;
  sort_by?: 'scheduled_start' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ExecutionListResponse {
  items: Execution[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_applications: number;
  applications_by_status: {
    pending: number;
    in_progress: number;
    completed: number;
    failed: number;
    rollback: number;
  };
  total_waves: number;
  active_waves: number;
  total_executions: number;
  executions_this_week: number;
  total_downtime_minutes: number;
  average_downtime_minutes: number;
  success_rate_percent: number;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}