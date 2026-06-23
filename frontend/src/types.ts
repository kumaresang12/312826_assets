export const PIPELINE_STATUS_OPTIONS = ['draft', 'pending_approval', 'approved', 'running', 'paused', 'completed', 'failed', 'rolled_back'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const DATA_SENSITIVITY_OPTIONS = ['restricted', 'confidential', 'internal'] as const;
export type DataSensitivity = typeof DATA_SENSITIVITY_OPTIONS[number];
export const PIPELINE_TYPE_OPTIONS = ['automated', 'manual', 'hybrid'] as const;
export type PipelineType = typeof PIPELINE_TYPE_OPTIONS[number];
export const COMPLIANCE_REQUIREMENT_OPTIONS = ['GDPR', 'HIPAA', 'PCI-DSS', 'SOC2'] as const;
export type ComplianceRequirement = typeof COMPLIANCE_REQUIREMENT_OPTIONS[number];
export const JOB_STATUS_OPTIONS = ['queued', 'running', 'paused', 'completed', 'failed', 'rolled_back'] as const;
export type JobStatus = typeof JOB_STATUS_OPTIONS[number];
export const CHECKPOINT_TYPE_OPTIONS = ['data_classification', 'compliance_validation', 'crb_approval', 'reconciliation'] as const;
export type CheckpointType = typeof CHECKPOINT_TYPE_OPTIONS[number];
export const CHECKPOINT_STATUS_OPTIONS = ['pending', 'in_review', 'approved', 'rejected', 'auto_passed'] as const;
export type CheckpointStatus = typeof CHECKPOINT_STATUS_OPTIONS[number];
export const REVIEW_DECISION_OPTIONS = ['approved', 'rejected'] as const;
export type ReviewDecision = typeof REVIEW_DECISION_OPTIONS[number];
export interface PipelineResponse {
  id: string;
  pipeline_number: string;
  name: string;
  description: string;
  source_module: string;
  data_sensitivity: DataSensitivity;
  pipeline_type: PipelineType;
  status: PipelineStatus;
  priority_score: number;
  compliance_requirements: string[];
  transformation_rules: string;
  rollback_enabled: boolean;
  total_records: number;
  processed_records: number;
  failed_records: number;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface PipelineCreate {
  name: string;
  description?: string;
  source_module: string;
  data_sensitivity: DataSensitivity;
  pipeline_type: PipelineType;
  priority_score?: number;
  compliance_requirements?: ComplianceRequirement[];
  transformation_rules?: string;
  rollback_enabled?: boolean;
}
export interface PipelineUpdate {
  name?: string;
  description?: string;
  data_sensitivity?: DataSensitivity;
  pipeline_type?: PipelineType;
  priority_score?: number;
  compliance_requirements?: ComplianceRequirement[];
  transformation_rules?: string;
  rollback_enabled?: boolean;
  status?: PipelineStatus;
}
export interface PipelineListParams {
  search?: string;
  status?: PipelineStatus;
  data_sensitivity?: DataSensitivity;
  sort_by?: 'name' | 'created_at' | 'priority_score' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PipelineListResponse {
  items: PipelineResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MigrationJobResponse {
  id: string;
  job_number: string;
  pipeline_id: string;
  pipeline_name: string;
  status: JobStatus;
  total_records: number;
  processed_records: number;
  failed_records: number;
  progress_percentage: number;
  error_log: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface MigrationJobListParams {
  pipeline_id?: string;
  status?: JobStatus;
  sort_by?: 'started_at' | 'completed_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MigrationJobListResponse {
  items: MigrationJobResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RollbackRequest {
  reason: string;
  rollback_to_checkpoint_id?: string;
}
export interface CheckpointResponse {
  id: string;
  checkpoint_number: string;
  job_id: string;
  job_number: string;
  checkpoint_type: CheckpointType;
  status: CheckpointStatus;
  validation_results: string;
  reviewer_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface CheckpointListParams {
  job_id?: string;
  checkpoint_type?: CheckpointType;
  status?: CheckpointStatus;
  page?: number;
  page_size?: number;
}
export interface CheckpointListResponse {
  items: CheckpointResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CheckpointReview {
  decision: ReviewDecision;
  reviewer_name: string;
  reviewer_notes?: string;
}
export interface DashboardStats {
  total_pipelines: number;
  active_pipelines: number;
  completed_pipelines: number;
  failed_pipelines: number;
  pending_checkpoints: number;
  running_jobs: number;
  total_records_processed: number;
  compliance_pass_rate: number;
}