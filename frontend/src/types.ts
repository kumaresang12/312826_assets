export const SOURCE_TYPE_OPTIONS = ['sql_server', 'oracle'] as const;
export type SourceType = typeof SOURCE_TYPE_OPTIONS[number];
export const PIPELINE_STATUS_OPTIONS = ['active', 'paused', 'error', 'completed'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const COLLECTION_OPTIONS = ['customers', 'products', 'orders', 'inventory'] as const;
export type Collection = typeof COLLECTION_OPTIONS[number];
export const SYNC_MODE_OPTIONS = ['full', 'incremental', 'dual_write'] as const;
export type SyncMode = typeof SYNC_MODE_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['running', 'completed', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export const RULE_TYPE_OPTIONS = ['field_mapping', 'type_conversion', 'denormalization', 'embedding', 'aggregation'] as const;
export type RuleType = typeof RULE_TYPE_OPTIONS[number];
export const VALIDATION_TYPE_OPTIONS = ['row_count', 'checksum', 'referential_integrity', 'schema_validation'] as const;
export type ValidationType = typeof VALIDATION_TYPE_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['passed', 'failed', 'warning'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export interface Pipeline {
  id: string;
  name: string;
  description: string | null;
  source_type: SourceType;
  source_connection_string: string;
  target_collection: Collection;
  sync_mode: SyncMode;
  schedule_cron: string | null;
  status: PipelineStatus;
  last_run_at: string | null;
  records_synced: number;
  error_count: number;
  created_at: string;
  updated_at: string;
}
export interface PipelineCreate {
  name: string;
  description?: string | null;
  source_type: SourceType;
  source_connection_string: string;
  target_collection: Collection;
  sync_mode: SyncMode;
  schedule_cron?: string | null;
}
export interface PipelineUpdate {
  name?: string;
  description?: string | null;
  source_connection_string?: string;
  sync_mode?: SyncMode;
  schedule_cron?: string | null;
}
export interface PipelineListParams {
  source_type?: string;
  status?: string;
  collection?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface PipelineListResponse {
  items: Pipeline[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Execution {
  id: string;
  execution_number: string;
  pipeline_id: string;
  pipeline_name: string;
  status: ExecutionStatus;
  started_at: string;
  completed_at: string | null;
  records_extracted: number;
  records_transformed: number;
  records_loaded: number;
  records_failed: number;
  error_message: string | null;
  duration_seconds: number | null;
  created_at: string;
  updated_at: string;
}
export interface ExecutionListParams {
  pipeline_id?: string;
  status?: string;
  search?: string;
  sort_by?: string;
  order?: string;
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
export interface TransformationRule {
  id: string;
  name: string;
  description: string | null;
  target_collection: Collection;
  rule_type: RuleType;
  source_field: string;
  target_field: string;
  transformation_expression: string | null;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface TransformationRuleCreate {
  name: string;
  description?: string | null;
  target_collection: Collection;
  rule_type: RuleType;
  source_field: string;
  target_field: string;
  transformation_expression?: string | null;
  priority: number;
  is_active?: boolean;
}
export interface TransformationRuleUpdate {
  name?: string;
  description?: string | null;
  source_field?: string;
  target_field?: string;
  transformation_expression?: string | null;
  priority?: number;
  is_active?: boolean;
}
export interface TransformationRuleListParams {
  collection?: string;
  rule_type?: string;
  is_active?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TransformationRuleListResponse {
  items: TransformationRule[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ValidationResult {
  id: string;
  execution_id: string;
  execution_number: string;
  validation_type: ValidationType;
  target_collection: Collection;
  status: ValidationStatus;
  source_value: string | null;
  target_value: string | null;
  discrepancy_count: number;
  details: string | null;
  validated_at: string;
  created_at: string;
}
export interface ValidationResultListParams {
  execution_id?: string;
  validation_type?: string;
  status?: string;
  collection?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ValidationResultListResponse {
  items: ValidationResult[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_pipelines: number;
  active_pipelines: number;
  paused_pipelines: number;
  error_pipelines: number;
  total_executions_today: number;
  successful_executions_today: number;
  failed_executions_today: number;
  total_records_synced_today: number;
  validation_pass_rate: number;
  recent_executions: Execution[];
}