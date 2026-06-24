export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'on_hold'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];

export const BUNDLE_COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type BundleComplexity = typeof BUNDLE_COMPLEXITY_OPTIONS[number];

export const BUNDLE_STATUS_OPTIONS = ['pending', 'migrating', 'testing', 'deployed', 'rolled_back'] as const;
export type BundleStatus = typeof BUNDLE_STATUS_OPTIONS[number];

export const MIGRATION_APPROACH_OPTIONS = ['strangler', 'parallel_run', 'big_bang'] as const;
export type MigrationApproach = typeof MIGRATION_APPROACH_OPTIONS[number];

export const EXECUTION_TYPE_OPTIONS = ['full_migration', 'schema_only', 'validation', 'rollback'] as const;
export type ExecutionType = typeof EXECUTION_TYPE_OPTIONS[number];

export const EXECUTION_STATUS_OPTIONS = ['queued', 'running', 'passed', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];

export interface WaveResponse {
  id: string;
  wave_number: number;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  bundle_count: number;
  created_at: string;
  updated_at: string;
}

export interface WaveCreate {
  wave_number: number;
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  status?: WaveStatus;
}

export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
}

export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: 'wave_number' | 'start_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface BundleResponse {
  id: string;
  wave_id: string | null;
  wave_name: string | null;
  name: string;
  source_service: string;
  description: string | null;
  complexity: BundleComplexity;
  status: BundleStatus;
  endpoint_count: number;
  estimated_hours: number | null;
  migration_approach: MigrationApproach;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BundleCreate {
  wave_id?: string | null;
  name: string;
  source_service: string;
  description?: string;
  complexity: BundleComplexity;
  endpoint_count?: number;
  estimated_hours?: number;
  migration_approach?: MigrationApproach;
  notes?: string;
}

export interface BundleUpdate {
  wave_id?: string | null;
  name?: string;
  source_service?: string;
  description?: string;
  complexity?: BundleComplexity;
  status?: BundleStatus;
  endpoint_count?: number;
  estimated_hours?: number;
  migration_approach?: MigrationApproach;
  notes?: string;
}

export interface BundleListParams {
  wave_id?: string;
  status?: BundleStatus;
  complexity?: BundleComplexity;
  search?: string;
  sort_by?: 'name' | 'complexity' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface BundleListResponse {
  items: BundleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ExecutionResponse {
  id: string;
  execution_number: string;
  bundle_id: string;
  bundle_name: string;
  execution_type: ExecutionType;
  status: ExecutionStatus;
  canary_percentage: number;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  test_passed: number;
  test_failed: number;
  error_message: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExecutionCreate {
  bundle_id: string;
  execution_type: ExecutionType;
  canary_percentage?: number;
  notes?: string;
}

export interface ExecutionListParams {
  bundle_id?: string;
  status?: ExecutionStatus;
  execution_type?: ExecutionType;
  sort_by?: 'started_at' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ExecutionListResponse {
  items: ExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardSummary {
  total_waves: number;
  waves_in_progress: number;
  waves_completed: number;
  total_bundles: number;
  bundles_deployed: number;
  bundles_pending: number;
  total_executions: number;
  executions_passed: number;
  executions_failed: number;
  overall_progress_percent: number;
}