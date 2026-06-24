export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'validated'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];

export const SOURCE_LANGUAGE_OPTIONS = ['java'] as const;
export type SourceLanguage = typeof SOURCE_LANGUAGE_OPTIONS[number];

export const TARGET_LANGUAGE_OPTIONS = ['python'] as const;
export type TargetLanguage = typeof TARGET_LANGUAGE_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const VALIDATION_STATUS_OPTIONS = ['running', 'passed', 'failed', 'error'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];

export const METRIC_TYPE_OPTIONS = ['latency', 'throughput', 'memory', 'cpu'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];

export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  source_language: SourceLanguage;
  target_language: TargetLanguage;
  source_path: string | null;
  target_path: string | null;
  status: ModuleStatus;
  progress_percent: number;
  has_ai_features: boolean;
  ai_capabilities: string | null;
  priority: Priority;
  created_at: string;
  updated_at: string;
}

export interface ModuleCreate {
  name: string;
  description?: string;
  source_language: SourceLanguage;
  target_language: TargetLanguage;
  source_path?: string;
  target_path?: string;
  has_ai_features?: boolean;
  ai_capabilities?: string;
  priority?: Priority;
}

export interface ModuleUpdate {
  name?: string;
  description?: string;
  source_path?: string;
  target_path?: string;
  status?: ModuleStatus;
  progress_percent?: number;
  has_ai_features?: boolean;
  ai_capabilities?: string;
  priority?: Priority;
}

export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  source_language?: SourceLanguage;
  has_ai_features?: boolean;
  sort_by?: 'name' | 'created_at' | 'progress_percent' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ValidationResponse {
  id: string;
  module_id: string;
  module_name: string;
  test_input: string;
  java_output: string | null;
  python_output: string | null;
  status: ValidationStatus;
  execution_time_ms: number;
  difference_summary: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ValidationCreate {
  module_id: string;
  test_input: string;
  notes?: string;
}

export interface ValidationListParams {
  module_id?: string;
  status?: ValidationStatus;
  sort_by?: 'created_at' | 'execution_time_ms';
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

export interface BenchmarkResponse {
  id: string;
  module_id: string;
  module_name: string;
  metric_type: MetricType;
  java_value: number;
  python_value: number;
  unit: string;
  improvement_percent: number;
  test_iterations: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BenchmarkCreate {
  module_id: string;
  metric_type: MetricType;
  java_value: number;
  python_value: number;
  unit: string;
  test_iterations?: number;
  notes?: string;
}

export interface BenchmarkListParams {
  module_id?: string;
  metric_type?: MetricType;
  sort_by?: 'created_at' | 'python_value' | 'java_value';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface BenchmarkListResponse {
  items: BenchmarkResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_modules: number;
  modules_pending: number;
  modules_in_progress: number;
  modules_completed: number;
  modules_validated: number;
  ai_enabled_modules: number;
  total_validations: number;
  validations_passed: number;
  validations_failed: number;
  average_progress_percent: number;
}