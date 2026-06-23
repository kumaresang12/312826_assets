export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const WAVE_PHASE_OPTIONS = ['foundation', 'core_services', 'business_logic', 'optimization'] as const;
export type WavePhase = typeof WAVE_PHASE_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'validated', 'deployed', 'decommissioned'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const REPORT_TYPE_OPTIONS = ['weekly', 'milestone', 'final'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export interface WaveResponse {
  id: string;
  name: string;
  description?: string;
  phase: WavePhase;
  status: WaveStatus;
  start_date?: string;
  target_end_date?: string;
  actual_end_date: string | null;
  component_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  name: string;
  description?: string;
  phase: WavePhase;
  status?: WaveStatus;
  start_date?: string;
  target_end_date?: string;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  phase?: WavePhase;
  status?: WaveStatus;
  start_date?: string;
  target_end_date?: string;
  actual_end_date?: string;
}
export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: 'name' | 'start_date' | 'created_at';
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
export interface ComponentResponse {
  id: string;
  name: string;
  description?: string;
  wave_id: string;
  wave_name: string;
  original_language: string;
  target_language: string;
  lines_of_code: number;
  priority: Priority;
  status: ComponentStatus;
  assigned_team: string | null;
  repository_url: string | null;
  code_coverage: number | null;
  performance_variance: number | null;
  meets_coverage_target: boolean;
  meets_performance_target: boolean;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  wave_id: string;
  original_language?: string;
  target_language?: string;
  lines_of_code: number;
  priority?: Priority;
  status?: ComponentStatus;
  assigned_team?: string;
  repository_url?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  wave_id?: string;
  lines_of_code?: number;
  priority?: Priority;
  status?: ComponentStatus;
  assigned_team?: string;
  repository_url?: string;
  code_coverage?: number;
  performance_variance?: number;
}
export interface ComponentListParams {
  search?: string;
  wave_id?: string;
  status?: ComponentStatus;
  priority?: Priority;
  sort_by?: 'name' | 'priority' | 'code_coverage' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface QualityReportResponse {
  id: string;
  component_id: string;
  component_name: string;
  report_date: string;
  report_type: ReportType;
  code_coverage: number;
  tests_passed: number;
  tests_failed: number;
  security_vulnerabilities: number;
  performance_score: number | null;
  notes: string | null;
  passed_quality_gate: boolean;
  created_at: string;
  updated_at: string;
}
export interface QualityReportCreate {
  component_id: string;
  report_date: string;
  report_type: ReportType;
  code_coverage: number;
  tests_passed: number;
  tests_failed: number;
  security_vulnerabilities?: number;
  performance_score?: number;
  notes?: string;
}
export interface QualityReportUpdate {
  report_date?: string;
  report_type?: ReportType;
  code_coverage?: number;
  tests_passed?: number;
  tests_failed?: number;
  security_vulnerabilities?: number;
  performance_score?: number;
  notes?: string;
}
export interface QualityReportListParams {
  component_id?: string;
  report_type?: ReportType;
  passed_quality_gate?: boolean;
  sort_by?: 'report_date' | 'code_coverage' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface QualityReportListResponse {
  items: QualityReportResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardSummary {
  total_waves: number;
  waves_completed: number;
  waves_in_progress: number;
  total_components: number;
  components_deployed: number;
  components_in_progress: number;
  average_code_coverage: number | null;
  components_meeting_coverage: number;
  components_meeting_performance: number;
  total_security_vulnerabilities: number;
}