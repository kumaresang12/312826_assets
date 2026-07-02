export const SOURCE_TYPE_OPTIONS = ['sql_server', 'oracle'] as const;
export type SourceType = typeof SOURCE_TYPE_OPTIONS[number];
export const PIPELINE_STATUS_OPTIONS = ['active', 'paused', 'error', 'completed'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const TARGET_COLLECTION_OPTIONS = ['customers', 'products', 'orders', 'inventory'] as const;
export type TargetCollection = typeof TARGET_COLLECTION_OPTIONS[number];
export const JOB_TYPE_OPTIONS = ['full_sync', 'incremental', 'validation', 'reconciliation'] as const;
export type JobType = typeof JOB_TYPE_OPTIONS[number];
export const JOB_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed'] as const;
export type JobStatus = typeof JOB_STATUS_OPTIONS[number];
export const TRANSFORMATION_TYPE_OPTIONS = ['direct_map', 'type_cast', 'concatenate', 'split', 'lookup', 'embed_document', 'custom_expression'] as const;
export type TransformationType = typeof TRANSFORMATION_TYPE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['warning', 'error', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export interface PipelineResponse {
  id: string;
  name: string;
  description: string | null;
  source_type: SourceType;
  source_connection_string: string;
  source_table: string | null;
  target_collection: TargetCollection;
  status: PipelineStatus;
  sync_interval_minutes: number;
  batch_size: number;
  enable_dual_write: boolean;
  last_sync_at: string | null;
  records_synced: number;
  created_at: string;
  updated_at: string;
}
export interface PipelineCreate {
  name: string;
  description?: string;
  source_type: SourceType;
  source_connection_string: string;
  source_table?: string;
  target_collection: TargetCollection;
  sync_interval_minutes?: number;
  batch_size?: number;
  enable_dual_write?: boolean;
}
export interface PipelineUpdate {
  name?: string;
  description?: string;
  source_connection_string?: string;
  source_table?: string;
  sync_interval_minutes?: number;
  batch_size?: number;
  enable_dual_write?: boolean;
}
export interface PipelineListParams {
  source_type?: SourceType;
  status?: PipelineStatus;
  collection_name?: string;
  page?: number;
  page_size?: number;
}
export interface PipelineListResponse {
  items: PipelineResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface SyncJobResponse {
  id: string;
  pipeline_id: string;
  pipeline_name: string;
  job_type: JobType;
  status: JobStatus;
  records_processed: number;
  records_failed: number;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  created_at: string;
  updated_at: string;
}
export interface SyncJobCreate {
  pipeline_id: string;
  job_type: JobType;
}
export interface SyncJobListParams {
  pipeline_id?: string;
  status?: JobStatus;
  job_type?: JobType;
  page?: number;
  page_size?: number;
}
export interface SyncJobListResponse {
  items: SyncJobResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TransformationRuleResponse {
  id: string;
  pipeline_id: string;
  pipeline_name: string;
  source_table: string | null;
  source_field: string;
  target_collection: TargetCollection | null;
  target_field: string;
  transformation_type: TransformationType;
  transformation_expression: string | null;
  default_value: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface TransformationRuleCreate {
  pipeline_id: string;
  source_table?: string;
  source_field: string;
  target_collection?: TargetCollection;
  target_field: string;
  transformation_type: TransformationType;
  transformation_expression?: string | null;
  default_value?: string | null;
  is_active?: boolean;
}
export interface TransformationRuleUpdate {
  source_table?: string;
  source_field?: string;
  target_field?: string;
  transformation_type?: TransformationType;
  transformation_expression?: string | null;
  default_value?: string | null;
  is_active?: boolean;
}
export interface TransformationRuleListParams {
  pipeline_id?: string;
  source_table?: string;
  target_collection?: TargetCollection;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface TransformationRuleListResponse {
  items: TransformationRuleResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ErrorLogResponse {
  id: string;
  pipeline_id: string | null;
  pipeline_name: string | null;
  job_id: string | null;
  severity: Severity;
  error_code: string;
  error_message: string;
  source_record_id: string | null;
  stack_trace: string | null;
  is_resolved: boolean;
  resolution_notes: string | null;
  resolved_at: string | null;
  created_at: string;
}
export interface ErrorLogListParams {
  pipeline_id?: string;
  job_id?: string;
  severity?: Severity;
  is_resolved?: boolean;
  page?: number;
  page_size?: number;
}
export interface ErrorLogListResponse {
  items: ErrorLogResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ResolveErrorInput {
  resolution_notes: string;
}
export interface DashboardStats {
  total_pipelines: number;
  active_pipelines: number;
  paused_pipelines: number;
  error_pipelines: number;
  total_sync_jobs_today: number;
  completed_jobs_today: number;
  failed_jobs_today: number;
  total_records_synced: number;
  unresolved_errors: number;
  recent_jobs: SyncJobResponse[];
}