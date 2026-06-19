export const WAVE_OPTIONS = ['wave_1', 'wave_2', 'wave_3', 'wave_4'] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const WORKLOAD_STATUS_OPTIONS = ['pending', 'in_progress', 'validating', 'completed', 'failed'] as const;
export type WorkloadStatus = typeof WORKLOAD_STATUS_OPTIONS[number];
export const MIGRATION_PATTERN_OPTIONS = ['rehost', 'replatform', 'refactor', 'rearchitect'] as const;
export type MigrationPattern = typeof MIGRATION_PATTERN_OPTIONS[number];
export const VALIDATION_TYPE_OPTIONS = ['performance', 'security', 'disaster_recovery', 'integration', 'uat', 'parallel_run'] as const;
export type ValidationType = typeof VALIDATION_TYPE_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'passed', 'failed', 'blocked'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export const DOC_TYPE_OPTIONS = ['iac_template', 'network_diagram', 'security_policy', 'runbook', 'compliance_report'] as const;
export type DocType = typeof DOC_TYPE_OPTIONS[number];
export interface WorkloadResponse {
  id: string;
  workload_number: string;
  name: string;
  description: string | null;
  wave: Wave;
  status: WorkloadStatus;
  migration_pattern: MigrationPattern;
  source_system: string;
  source_details: string | null;
  target_service: string;
  target_region: string;
  target_date: string | null;
  assigned_team: string | null;
  notes: string | null;
  validation_count: number;
  passed_validations: number;
  created_at: string;
  updated_at: string;
}
export interface WorkloadCreate {
  name: string;
  description?: string;
  wave: Wave;
  migration_pattern: MigrationPattern;
  source_system: string;
  source_details?: string;
  target_service: string;
  target_region?: string;
  target_date?: string;
  assigned_team?: string;
  notes?: string;
}
export interface WorkloadUpdate {
  name?: string;
  description?: string;
  wave?: Wave;
  status?: WorkloadStatus;
  migration_pattern?: MigrationPattern;
  source_system?: string;
  source_details?: string;
  target_service?: string;
  target_region?: string;
  target_date?: string;
  assigned_team?: string;
  notes?: string;
}
export interface WorkloadListParams {
  search?: string;
  wave?: Wave;
  status?: WorkloadStatus;
  migration_pattern?: MigrationPattern;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WorkloadListResponse {
  items: WorkloadResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ValidationResponse {
  id: string;
  workload_id: string;
  workload_name: string;
  validation_type: ValidationType;
  title: string;
  description: string | null;
  status: ValidationStatus;
  acceptance_criteria: string | null;
  scheduled_date: string | null;
  completed_date: string | null;
  assigned_to: string | null;
  result_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ValidationCreate {
  workload_id: string;
  validation_type: ValidationType;
  title: string;
  description?: string;
  acceptance_criteria?: string;
  scheduled_date?: string;
  assigned_to?: string;
}
export interface ValidationUpdate {
  validation_type?: ValidationType;
  title?: string;
  description?: string;
  status?: ValidationStatus;
  acceptance_criteria?: string;
  scheduled_date?: string;
  completed_date?: string;
  assigned_to?: string;
  result_notes?: string;
}
export interface ValidationListParams {
  workload_id?: string;
  validation_type?: ValidationType;
  status?: ValidationStatus;
  sort_by?: string;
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
export interface ConfigurationResponse {
  id: string;
  workload_id: string;
  workload_name: string;
  doc_type: DocType;
  title: string;
  content: string;
  version: string;
  created_at: string;
  updated_at: string;
}
export interface ConfigurationCreate {
  workload_id: string;
  doc_type: DocType;
  title: string;
  content: string;
  version?: string;
}
export interface ConfigurationUpdate {
  doc_type?: DocType;
  title?: string;
  content?: string;
  version?: string;
}
export interface ConfigurationListParams {
  workload_id?: string;
  doc_type?: DocType;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ConfigurationListResponse {
  items: ConfigurationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_workloads: number;
  workloads_by_status: {
    pending: number;
    in_progress: number;
    validating: number;
    completed: number;
    failed: number;
  };
  workloads_by_wave: {
    wave_1: number;
    wave_2: number;
    wave_3: number;
    wave_4: number;
  };
  total_validations: number;
  validations_passed: number;
  validations_failed: number;
  validations_pending: number;
  total_configurations: number;
}