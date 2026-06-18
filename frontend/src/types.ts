export const MIGRATION_STRATEGY_OPTIONS = ['refactor', 'replatform', 'rehost'] as const;
export type MigrationStrategy = typeof MIGRATION_STRATEGY_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'validated', 'failed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['database', 'cache', 'messaging', 'search', 'compute', 'storage'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed', 'rollback'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const VALIDATION_TYPE_OPTIONS = ['data_consistency', 'performance', 'security', 'functional'] as const;
export type ValidationType = typeof VALIDATION_TYPE_OPTIONS[number];
export const VALIDATION_RESULT_OPTIONS = ['pass', 'fail', 'warning', 'pending'] as const;
export type ValidationResult = typeof VALIDATION_RESULT_OPTIONS[number];
export interface Application {
  id: string;
  name: string;
  description: string;
  tier: number;
  migration_strategy: MigrationStrategy;
  status: ApplicationStatus;
  wave: number;
  data_size_gb: number;
  target_service: string;
  owner: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  tier: number;
  migration_strategy: MigrationStrategy;
  wave: number;
  data_size_gb?: number;
  target_service: string;
  owner: string;
  notes?: string | null;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  tier?: number;
  migration_strategy?: MigrationStrategy;
  status?: ApplicationStatus;
  wave?: number;
  data_size_gb?: number;
  target_service?: string;
  owner?: string;
  notes?: string | null;
}
export interface ApplicationListParams {
  search?: string;
  tier?: number;
  migration_strategy?: MigrationStrategy;
  status?: ApplicationStatus;
  wave?: number;
  sort_by?: 'name' | 'tier' | 'status' | 'created_at';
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
export interface Migration {
  id: string;
  application_id: string;
  task_name: string;
  task_type: TaskType;
  status: MigrationStatus;
  progress_percent: number;
  source_system: string;
  target_system: string;
  data_transferred_gb: number;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface MigrationCreate {
  application_id: string;
  task_name: string;
  task_type: TaskType;
  source_system: string;
  target_system: string;
  data_transferred_gb?: number;
}
export interface MigrationUpdate {
  task_name?: string;
  status?: MigrationStatus;
  progress_percent?: number;
  data_transferred_gb?: number;
  started_at?: string | null;
  completed_at?: string | null;
  error_message?: string | null;
}
export interface MigrationListParams {
  application_id?: string;
  task_type?: TaskType;
  status?: MigrationStatus;
  sort_by?: 'task_name' | 'status' | 'started_at' | 'progress_percent';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MigrationListResponse {
  items: Migration[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Validation {
  id: string;
  application_id: string;
  validation_name: string;
  validation_type: ValidationType;
  result: ValidationResult;
  source_row_count: number | null;
  target_row_count: number | null;
  checksum_match: boolean | null;
  execution_time_ms: number | null;
  details: string | null;
  executed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ValidationCreate {
  application_id: string;
  validation_name: string;
  validation_type: ValidationType;
  source_row_count?: number | null;
  target_row_count?: number | null;
  checksum_match?: boolean | null;
  execution_time_ms?: number | null;
  details?: string | null;
}
export interface ValidationUpdate {
  validation_name?: string;
  validation_type?: ValidationType;
  result?: ValidationResult;
  source_row_count?: number | null;
  target_row_count?: number | null;
  checksum_match?: boolean | null;
  execution_time_ms?: number | null;
  details?: string | null;
  executed_at?: string | null;
}
export interface ValidationListParams {
  application_id?: string;
  validation_type?: ValidationType;
  result?: ValidationResult;
  sort_by?: 'validation_name' | 'result' | 'executed_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ValidationListResponse {
  items: Validation[];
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
    migrated: number;
    validated: number;
    failed: number;
  };
  applications_by_tier: {
    tier_1: number;
    tier_2: number;
    tier_3: number;
    tier_4: number;
    tier_5: number;
  };
  total_data_size_gb: number;
  data_migrated_gb: number;
  active_migrations: number;
  validations_passed: number;
  validations_failed: number;
}