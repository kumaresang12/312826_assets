export const DATA_SOURCE_OPTIONS = ['php_legacy', 'django_new', 'dual_write'] as const;
export type DataSource = typeof DATA_SOURCE_OPTIONS[number];
export const DATASET_STATUS_OPTIONS = ['draft', 'active', 'deprecated', 'archived'] as const;
export type DatasetStatus = typeof DATASET_STATUS_OPTIONS[number];
export const VALIDATION_TYPE_OPTIONS = ['schema', 'freshness', 'completeness', 'accuracy', 'consistency'] as const;
export type ValidationType = typeof VALIDATION_TYPE_OPTIONS[number];
export const VALIDATION_RESULT_OPTIONS = ['passed', 'failed', 'warning', 'skipped'] as const;
export type ValidationResult = typeof VALIDATION_RESULT_OPTIONS[number];
export const RECONCILIATION_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed'] as const;
export type ReconciliationStatus = typeof RECONCILIATION_STATUS_OPTIONS[number];
export interface DatasetResponse {
  id: string;
  name: string;
  description: string | null;
  data_source: DataSource;
  status: DatasetStatus;
  schema_definition: string;
  freshness_threshold_minutes: number;
  enable_temporal_tracking: boolean;
  enable_immutable_layers: boolean;
  record_count: number;
  last_sync_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DatasetCreateRequest {
  name: string;
  description?: string;
  data_source: DataSource;
  schema_definition: string;
  freshness_threshold_minutes?: number;
  enable_temporal_tracking?: boolean;
  enable_immutable_layers?: boolean;
}
export interface DatasetUpdateRequest {
  name?: string;
  description?: string;
  status?: DatasetStatus;
  freshness_threshold_minutes?: number;
  enable_temporal_tracking?: boolean;
  enable_immutable_layers?: boolean;
}
export interface DatasetListParams {
  search?: string;
  status?: DatasetStatus;
  data_source?: DataSource;
  sort_by?: 'name' | 'created_at' | 'updated_at' | 'record_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DatasetListResponse {
  items: DatasetResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ValidationResponse {
  id: string;
  dataset_id: string;
  dataset_name: string;
  validation_type: ValidationType;
  result: ValidationResult;
  score: number | null;
  records_checked: number;
  records_failed: number;
  error_details: string | null;
  parameters: string | null;
  executed_at: string;
  duration_ms: number | null;
  created_at: string;
}
export interface ValidationCreateRequest {
  dataset_id: string;
  validation_type: ValidationType;
  parameters?: string;
}
export interface ValidationListParams {
  dataset_id?: string;
  validation_type?: ValidationType;
  result?: ValidationResult;
  sort_by?: 'executed_at' | 'validation_type' | 'result';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ValidationListResponse {
  items: ValidationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ReconciliationResponse {
  id: string;
  dataset_id: string;
  dataset_name: string;
  status: ReconciliationStatus;
  php_record_count: number;
  django_record_count: number;
  matched_count: number;
  mismatched_count: number;
  missing_in_php_count: number;
  missing_in_django_count: number;
  match_rate: number | null;
  meets_threshold: boolean | null;
  sample_size: number;
  comparison_fields: string | null;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
}
export interface ReconciliationCreateRequest {
  dataset_id: string;
  sample_size?: number;
  comparison_fields?: string;
}
export interface ReconciliationListParams {
  dataset_id?: string;
  status?: ReconciliationStatus;
  match_rate_min?: number;
  sort_by?: 'started_at' | 'completed_at' | 'match_rate' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ReconciliationListResponse {
  items: ReconciliationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_datasets: number;
  active_datasets: number;
  total_validations_today: number;
  validations_passed_today: number;
  validations_failed_today: number;
  total_reconciliations_today: number;
  avg_match_rate: number | null;
  datasets_below_threshold: number;
  recent_validations: ValidationResponse[];
  recent_reconciliations: ReconciliationResponse[];
}