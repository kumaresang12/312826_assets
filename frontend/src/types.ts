export const UTILITY_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'validated'] as const;
export type UtilityStatus = typeof UTILITY_STATUS_OPTIONS[number];
export const RISK_LEVEL_OPTIONS = ['low', 'medium', 'high'] as const;
export type RiskLevel = typeof RISK_LEVEL_OPTIONS[number];
export const JOB_STATUS_OPTIONS = ['queued', 'running', 'completed', 'failed'] as const;
export type JobStatus = typeof JOB_STATUS_OPTIONS[number];
export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export interface UtilityResponse {
  id: string;
  name: string;
  description: string | null;
  source_path: string;
  commands: string[];
  flags: string[];
  exit_codes: number[];
  risk_level: RiskLevel;
  priority: number;
  status: UtilityStatus;
  dependencies: string[];
  created_at: string;
  updated_at: string;
}

export interface UtilityCreate {
  name: string;
  description?: string;
  source_path: string;
  commands?: string[];
  flags?: string[];
  exit_codes?: number[];
  risk_level: RiskLevel;
  priority?: number;
  dependencies?: string[];
}

export interface UtilityUpdate {
  name?: string;
  description?: string;
  source_path?: string;
  commands?: string[];
  flags?: string[];
  exit_codes?: number[];
  risk_level?: RiskLevel;
  priority?: number;
  status?: UtilityStatus;
  dependencies?: string[];
}

export interface UtilityListParams {
  search?: string;
  status?: UtilityStatus;
  risk_level?: RiskLevel;
  sort_by?: 'name' | 'created_at' | 'priority' | 'risk_level';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface UtilityListResponse {
  items: UtilityResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MigrationJobResponse {
  id: string;
  utility_id: string;
  utility_name?: string;
  job_number: string;
  status: JobStatus;
  progress_percent: number;
  worker_count: number;
  notes: string | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MigrationJobCreate {
  utility_id: string;
  notes?: string;
  worker_count?: number;
}

export interface MigrationJobUpdate {
  status?: JobStatus;
  progress_percent?: number;
  notes?: string;
  error_message?: string;
}

export interface MigrationJobListParams {
  utility_id?: string;
  status?: JobStatus;
  sort_by?: 'created_at' | 'started_at' | 'completed_at';
  order?: SortOrder;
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

export interface TestResultResponse {
  id: string;
  job_id: string;
  utility_id?: string;
  utility_name?: string;
  test_name: string;
  test_command: string | null;
  passed: boolean;
  cpp_output: string | null;
  python_output: string | null;
  cpp_exit_code: number | null;
  python_exit_code: number | null;
  execution_time_ms: number | null;
  diff_details: string | null;
  created_at: string;
}

export interface TestResultCreate {
  job_id: string;
  test_name: string;
  test_command?: string;
  passed: boolean;
  cpp_output?: string;
  python_output?: string;
  cpp_exit_code?: number;
  python_exit_code?: number;
  execution_time_ms?: number;
  diff_details?: string;
}

export interface TestResultListParams {
  job_id?: string;
  utility_id?: string;
  passed?: boolean;
  sort_by?: 'created_at' | 'test_name' | 'execution_time_ms';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface TestResultListResponse {
  items: TestResultResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_utilities: number;
  utilities_by_status: {
    pending?: number;
    in_progress?: number;
    migrated?: number;
    validated?: number;
  };
  utilities_by_risk: {
    low?: number;
    medium?: number;
    high?: number;
  };
  total_jobs: number;
  jobs_by_status: {
    queued?: number;
    running?: number;
    completed?: number;
    failed?: number;
  };
  total_tests: number;
  tests_passed: number;
  tests_failed: number;
  overall_pass_rate: number;
}