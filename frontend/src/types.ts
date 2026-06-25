export const SOURCE_SYSTEM_OPTIONS = ['SAP_ERP', 'WMS', 'PIM', 'SUPPLIER_PORTAL', 'MARKETPLACE'] as const;
export type SourceSystem = typeof SOURCE_SYSTEM_OPTIONS[number];
export const JOB_TYPE_OPTIONS = ['CATALOG', 'INVENTORY'] as const;
export type JobType = typeof JOB_TYPE_OPTIONS[number];
export const SYNC_JOB_STATUS_OPTIONS = ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'] as const;
export type SyncJobStatus = typeof SYNC_JOB_STATUS_OPTIONS[number];
export const SYNC_JOB_UPDATE_STATUS_OPTIONS = ['PENDING', 'CANCELLED'] as const;
export type SyncJobUpdateStatus = typeof SYNC_JOB_UPDATE_STATUS_OPTIONS[number];
export const EXCEPTION_TYPE_OPTIONS = ['DATA_MISMATCH', 'MISSING_RECORD', 'DUPLICATE', 'VALIDATION_ERROR', 'SYNC_FAILURE'] as const;
export type ExceptionType = typeof EXCEPTION_TYPE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const EXCEPTION_STATUS_OPTIONS = ['OPEN', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'AUTO_RESOLVED'] as const;
export type ExceptionStatus = typeof EXCEPTION_STATUS_OPTIONS[number];
export const EXCEPTION_UPDATE_STATUS_OPTIONS = ['OPEN', 'UNDER_REVIEW'] as const;
export type ExceptionUpdateStatus = typeof EXCEPTION_UPDATE_STATUS_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['SYNC_JOB', 'EXCEPTION', 'PRODUCT', 'INVENTORY'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const ACTION_OPTIONS = ['CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'TRIGGER'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export interface SyncJob {
  id: string;
  job_number: string;
  name: string;
  source_system: SourceSystem;
  job_type: JobType;
  status: SyncJobStatus;
  schedule_cron: string | null;
  last_run_at: string | null;
  next_run_at: string | null;
  records_processed: number;
  records_failed: number;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface SyncJobCreate {
  name: string;
  source_system: SourceSystem;
  job_type: JobType;
  schedule_cron?: string | null;
}
export interface SyncJobUpdate {
  name?: string;
  status?: SyncJobUpdateStatus;
  schedule_cron?: string | null;
}
export interface SyncJobListResponse {
  items: SyncJob[];
  total: number;
  page: number;
  page_size: number;
}
export interface SyncJobListParams {
  source_system?: SourceSystem;
  job_type?: JobType;
  status?: SyncJobStatus;
  page?: number;
  page_size?: number;
}
export interface Exception {
  id: string;
  exception_number: string;
  sync_job_id: string | null;
  exception_type: ExceptionType;
  severity: Severity;
  status: ExceptionStatus;
  source_system: SourceSystem;
  affected_sku: string | null;
  description: string;
  source_value: string | null;
  target_value: string | null;
  resolution_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExceptionCreate {
  sync_job_id?: string | null;
  exception_type: ExceptionType;
  severity: Severity;
  source_system: SourceSystem;
  affected_sku?: string | null;
  description: string;
  source_value?: string | null;
  target_value?: string | null;
}
export interface ExceptionUpdate {
  severity?: Severity;
  status?: ExceptionUpdateStatus;
  resolution_notes?: string | null;
}
export interface ExceptionApproval {
  resolved_by: string;
  resolution_notes: string;
}
export interface ExceptionRejection {
  resolved_by: string;
  resolution_notes: string;
}
export interface ExceptionListResponse {
  items: Exception[];
  total: number;
  page: number;
  page_size: number;
}
export interface ExceptionListParams {
  exception_type?: ExceptionType;
  severity?: Severity;
  status?: ExceptionStatus;
  source_system?: SourceSystem;
  page?: number;
  page_size?: number;
}
export interface AuditLog {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: Action;
  performed_by: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}
export interface AuditLogListResponse {
  items: AuditLog[];
  total: number;
  page: number;
  page_size: number;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  action?: Action;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardSummary {
  total_sync_jobs: number;
  running_jobs: number;
  failed_jobs_today: number;
  open_exceptions: number;
  critical_exceptions: number;
  exceptions_resolved_today: number;
  records_synced_today: number;
  last_updated_at: string;
}