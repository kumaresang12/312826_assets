export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed', 'rolled_back'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];

export const VALIDATION_TEST_TYPE_OPTIONS = ['row_count', 'checksum', 'constraint', 'referential_integrity', 'performance', 'functional'] as const;
export type ValidationTestType = typeof VALIDATION_TEST_TYPE_OPTIONS[number];

export const VALIDATION_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];

export const SIGNOFF_TYPE_OPTIONS = ['technical', 'qa', 'uat', 'go_nogo'] as const;
export type SignoffType = typeof SIGNOFF_TYPE_OPTIONS[number];

export const SIGNOFF_DECISION_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type SignoffDecision = typeof SIGNOFF_DECISION_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface MigrationCreate {
  name: string;
  description?: string;
  source_database: string;
  target_database: string;
  schema_conversion_rate?: number;
  performance_variance_target?: number;
}

export interface MigrationUpdate {
  name?: string;
  description?: string;
  status?: MigrationStatus;
  schema_conversion_rate?: number;
  performance_variance_target?: number;
}

export interface MigrationResponse {
  id: string;
  name: string;
  description: string;
  source_database: string;
  target_database: string;
  status: MigrationStatus;
  schema_conversion_rate: number;
  performance_variance_target: number;
  created_at: string;
  updated_at: string;
}

export interface MigrationListParams {
  search?: string;
  status?: MigrationStatus;
  sort_by?: 'name' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface MigrationListResponse {
  items: MigrationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ValidationCreate {
  migration_id: string;
  table_name: string;
  test_type: ValidationTestType;
  oracle_value?: string;
  expected_threshold?: number;
}

export interface ValidationUpdate {
  table_name?: string;
  test_type?: ValidationTestType;
  status?: ValidationStatus;
  oracle_value?: string;
  postgres_value?: string;
  variance_percent?: number;
  expected_threshold?: number;
  error_message?: string;
}

export interface ValidationResponse {
  id: string;
  migration_id: string;
  table_name: string;
  test_type: ValidationTestType;
  status: ValidationStatus;
  oracle_value: string;
  postgres_value: string;
  variance_percent: number;
  expected_threshold: number;
  error_message: string;
  executed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ValidationListParams {
  migration_id?: string;
  test_type?: ValidationTestType;
  status?: ValidationStatus;
  sort_by?: 'table_name' | 'test_type' | 'status' | 'executed_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ValidationListResponse {
  items: ValidationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface SignoffCreate {
  migration_id: string;
  signoff_type: SignoffType;
  approver_name: string;
  approver_email?: string;
  comments?: string;
}

export interface SignoffUpdate {
  decision?: SignoffDecision;
  approver_name?: string;
  approver_email?: string;
  comments?: string;
}

export interface SignoffResponse {
  id: string;
  migration_id: string;
  signoff_type: SignoffType;
  decision: SignoffDecision;
  approver_name: string;
  approver_email: string;
  comments: string;
  signed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SignoffListParams {
  migration_id?: string;
  signoff_type?: SignoffType;
  decision?: SignoffDecision;
  sort_by?: 'signoff_type' | 'decision' | 'signed_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface SignoffListResponse {
  items: SignoffResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MigrationSummary {
  migration_id: string;
  migration_name: string;
  total_validations: number;
  passed_validations: number;
  failed_validations: number;
  pending_validations: number;
  total_signoffs: number;
  approved_signoffs: number;
  pending_signoffs: number;
  rejected_signoffs: number;
  is_ready_for_go: boolean;
}