export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'failed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const GATE_STATUS_OPTIONS = ['passed', 'failed', 'pending'] as const;
export type GateStatus = typeof GATE_STATUS_OPTIONS[number];
export interface WaveCreate {
  name: string;
  description?: string;
  sequence_number: number;
  start_date: string;
  end_date: string;
  entry_criteria?: string;
  exit_criteria?: string;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  sequence_number?: number;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
  entry_criteria?: string;
  exit_criteria?: string;
}
export interface WaveResponse {
  id: string;
  name: string;
  description?: string;
  sequence_number: number;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  entry_criteria?: string;
  exit_criteria?: string;
  application_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveListParams {
  status?: WaveStatus;
  search?: string;
  sort_by?: 'name' | 'sequence_number' | 'start_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  wave_id: string;
  complexity: Complexity;
  cpp_lines_of_code: number;
  dependencies?: string;
  owner?: string;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  wave_id?: string;
  complexity?: Complexity;
  cpp_lines_of_code?: number;
  status?: ApplicationStatus;
  dependencies?: string;
  owner?: string;
  test_coverage?: number;
  performance_variance?: number;
}
export interface ApplicationResponse {
  id: string;
  name: string;
  description?: string;
  wave_id: string;
  wave_name?: string;
  complexity: Complexity;
  cpp_lines_of_code: number;
  status: ApplicationStatus;
  dependencies?: string;
  owner?: string;
  test_coverage?: number;
  performance_variance?: number;
  quality_gate_passed?: boolean;
  created_at: string;
  updated_at: string;
}
export interface ApplicationListParams {
  wave_id?: string;
  status?: ApplicationStatus;
  complexity?: Complexity;
  search?: string;
  sort_by?: 'name' | 'complexity' | 'status' | 'test_coverage' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface QualityMetricCreate {
  application_id: string;
  test_coverage: number;
  critical_defects: number;
  high_defects: number;
  performance_variance?: number;
  cyclomatic_complexity?: number;
  linting_score?: number;
  security_issues?: number;
  notes?: string;
}
export interface QualityMetricUpdate {
  test_coverage?: number;
  critical_defects?: number;
  high_defects?: number;
  performance_variance?: number;
  cyclomatic_complexity?: number;
  linting_score?: number;
  security_issues?: number;
  notes?: string;
}
export interface QualityMetricResponse {
  id: string;
  application_id: string;
  application_name?: string;
  test_coverage: number;
  critical_defects: number;
  high_defects: number;
  performance_variance?: number;
  cyclomatic_complexity?: number;
  linting_score?: number;
  security_issues?: number;
  gate_status: GateStatus;
  notes?: string;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityMetricListParams {
  application_id?: string;
  gate_status?: GateStatus;
  sort_by?: 'recorded_at' | 'test_coverage' | 'performance_variance';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface QualityMetricListResponse {
  items: QualityMetricResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardSummary {
  total_waves: number;
  waves_in_progress: number;
  waves_completed: number;
  total_applications: number;
  applications_completed: number;
  applications_in_progress: number;
  applications_failed: number;
  average_test_coverage: number;
  average_performance_variance: number;
  quality_gates_passed: number;
  quality_gates_failed: number;
}