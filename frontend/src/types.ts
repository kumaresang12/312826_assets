export const PROJECT_STATUS_OPTIONS = ['planning', 'in_progress', 'completed', 'on_hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TARGET_PYTHON_VERSION_OPTIONS = ['3.6', '3.7', '3.8'] as const;
export type TargetPythonVersion = typeof TARGET_PYTHON_VERSION_OPTIONS[number];
export const WAVE_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const WAVE_TYPE_OPTIONS = ['foundation', 'core_layer', 'business_logic', 'integrations', 'hardening'] as const;
export type WaveType = typeof WAVE_TYPE_OPTIONS[number];
export const VALIDATION_TYPE_OPTIONS = ['test_coverage', 'type_hints', 'pylint_score', 'performance'] as const;
export type ValidationType = typeof VALIDATION_TYPE_OPTIONS[number];
export interface ProjectCreate {
  name: string;
  description?: string;
  java_version: string;
  target_python_version: TargetPythonVersion;
  estimated_lines_of_code: number;
  repository_url?: string;
  target_completion_date?: string;
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  repository_url?: string;
  target_completion_date?: string;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  java_version: string;
  target_python_version: string;
  estimated_lines_of_code: number;
  repository_url: string | null;
  status: ProjectStatus;
  target_completion_date: string | null;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'target_completion_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface WaveCreate {
  name: string;
  wave_type: WaveType;
  sequence_order: number;
  description?: string;
  planned_start_date?: string;
  planned_end_date?: string;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  status?: WaveStatus;
  planned_start_date?: string;
  planned_end_date?: string;
  actual_start_date?: string;
  actual_end_date?: string;
  notes?: string;
}
export interface WaveResponse {
  id: string;
  project_id: string;
  name: string;
  wave_type: WaveType;
  sequence_order: number;
  description: string | null;
  status: WaveStatus;
  planned_start_date: string | null;
  planned_end_date: string | null;
  actual_start_date: string | null;
  actual_end_date: string | null;
  notes: string | null;
  validation_passed: boolean;
  created_at: string;
  updated_at: string;
}
export interface WaveListParams {
  status?: WaveStatus;
}
export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
}
export interface ValidationCreate {
  validation_type: ValidationType;
  score: number;
  target_score?: number;
  details?: string;
}
export interface ValidationResponse {
  id: string;
  wave_id: string;
  validation_type: ValidationType;
  score: number;
  target_score: number;
  passed: boolean;
  details: string | null;
  created_at: string;
}
export interface ValidationListParams {
  validation_type?: ValidationType;
}
export interface ValidationListResponse {
  items: ValidationResponse[];
  total: number;
}
export interface DashboardStats {
  total_projects: number;
  projects_in_progress: number;
  projects_completed: number;
  total_waves: number;
  waves_completed: number;
  average_completion_percentage: number;
  validations_passed: number;
  validations_failed: number;
}