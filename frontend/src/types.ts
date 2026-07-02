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
export const RULE_TYPE_OPTIONS = ['field_mapping', 'data_conversion', 'embedding', 'denormalization'] as const;
export type RuleType = typeof RULE_TYPE_OPTIONS[number];
export const VALIDATION_TYPE_OPTIONS = ['row_count', 'checksum', 'referential_integrity', 'schema_validation'] as const;
export type ValidationType = typeof VALIDATION_TYPE_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['passed', 'failed', 'warning'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export interface Pipeline {
  id: string;
  name: string;
  description: string;
  source_type: SourceType;
  source_connection_string: string;
  target_collection: Collection;
  status: PipelineStatus;
  sync_mode: SyncMode;
  schedule_cron: string | null;
  last_run_at: string | null;
  records_synced: number;
  error_count: number;
  created_at: string;
  updated_at: string;
}
export interface PipelineCreate {
  name: string;
  description?: string;
  source_type: SourceType;
  source_connection_string: string;
  target_collection: Collection;
  sync_mode: SyncMode;
  schedule_cron?: string | null;
}
export interface PipelineUpdate {
  name?: string;
  description?: string;
  source_connection_string?: string;
  status?: 'active' | 'paused';
  sync_mode?: SyncMode;
  schedule_cron?: string | null;
}
export interface PipelineListParams {
  source_type?: SourceType;
  status?: PipelineStatus;
  collection?: Collection;
  search?: string;
  sort_by?: 'name' | 'created_at' | 'last_run_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PipelineListResponse {
  items: Pipeline[];
  total: number;
  page: number;
  page_size: number;
}
export interface Execution {
  id: string;
  pipeline_id: string;
  pipeline_name: string;
  status: ExecutionStatus;
  started_at: string;
  ended_at: string | null;
  records_processed: number;
  records_failed: number;
  error_message: string | null;
  duration_seconds: number | null;
  created_at: string;
  updated_at: string;
}
export interface ExecutionListParams {
  pipeline_id?: string;
  status?: ExecutionStatus;
  sort_by?: 'started_at' | 'ended_at' | 'records_processed';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ExecutionListResponse {
  items: Execution[];
  total: number;
  page: number;
  page_size: number;
}
export interface TransformationRule {
  id: string;
  pipeline_id: string;
  name: string;
  rule_type: RuleType;
  source_field: string;
  target_field: string;
  transformation_expression: string | null;
  is_active: boolean;
  execution_order: number;
  created_at: string;
  updated_at: string;
}
export interface TransformationRuleCreate {
  pipeline_id: string;
  name: string;
  rule_type: RuleType;
  source_field: string;
  target_field: string;
  transformation_expression?: string | null;
  is_active?: boolean;
  execution_order?: number;
}
export interface TransformationRuleUpdate {
  name?: string;
  source_field?: string;
  target_field?: string;
  transformation_expression?: string | null;
  is_active?: boolean;
  execution_order?: number;
}
export interface TransformationRuleListParams {
  pipeline_id?: string;
  rule_type?: RuleType;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface TransformationRuleListResponse {
  items: TransformationRule[];
  total: number;
  page: number;
  page_size: number;
}
export interface ValidationResult {
  id: string;
  execution_id: string;
  validation_type: ValidationType;
  status: ValidationStatus;
  source_value: string;
  target_value: string;
  discrepancy_details: string | null;
  validated_at: string;
  created_at: string;
}
export interface ValidationResultListParams {
  execution_id?: string;
  validation_type?: ValidationType;
  status?: ValidationStatus;
  page?: number;
  page_size?: number;
}
export interface ValidationResultListResponse {
  items: ValidationResult[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_pipelines: number;
  active_pipelines: number;
  pipelines_with_errors: number;
  total_executions_today: number;
  successful_executions_today: number;
  failed_executions_today: number;
  total_records_synced: number;
  validation_pass_rate: number;
  recent_executions: Execution[];
}