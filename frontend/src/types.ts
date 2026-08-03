export const WAVE_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'on_hold'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const RISK_LEVEL_OPTIONS = ['low', 'medium', 'high'] as const;
export type RiskLevel = typeof RISK_LEVEL_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['not_started', 'in_progress', 'migrated', 'testing', 'verified'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['simple', 'moderate', 'complex'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const SEVERITY_OPTIONS = ['p1', 'p2', 'p3', 'p4'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface WaveCreate {
  name: string;
  module_name: string;
  description?: string;
  total_components: number;
  duration_weeks: number;
  risk_level: RiskLevel;
  start_date?: string;
  feature_flag_name?: string;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  status?: WaveStatus;
  progress_percent?: number;
  rollout_percent?: number;
  start_date?: string;
  end_date?: string;
  feature_flag_name?: string;
}
export interface WaveResponse {
  id: string;
  name: string;
  module_name: string;
  description: string | null;
  total_components: number;
  migrated_components: number;
  duration_weeks: number;
  risk_level: RiskLevel;
  status: WaveStatus;
  progress_percent: number;
  rollout_percent: number;
  start_date: string | null;
  end_date: string | null;
  feature_flag_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  wave_id: string;
  angular_path: string;
  react_path?: string;
  complexity?: Complexity;
  has_state_management?: boolean;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  react_path?: string;
  status?: ComponentStatus;
  complexity?: Complexity;
  has_state_management?: boolean;
  unit_coverage?: number;
  integration_coverage?: number;
  e2e_coverage?: number;
  lighthouse_score?: number;
  notes?: string;
}
export interface ComponentResponse {
  id: string;
  name: string;
  wave_id: string;
  wave_name: string;
  angular_path: string;
  react_path: string | null;
  status: ComponentStatus;
  complexity: Complexity;
  has_state_management: boolean;
  unit_coverage: number | null;
  integration_coverage: number | null;
  e2e_coverage: number | null;
  lighthouse_score: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComponentListParams {
  wave_id?: string;
  status?: ComponentStatus;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DefectCreate {
  title: string;
  description?: string;
  component_id: string;
  severity: Severity;
  reporter?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: DefectStatus;
  assignee?: string;
  resolution_notes?: string;
}
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string | null;
  component_id: string;
  component_name: string;
  wave_id: string;
  wave_name: string;
  severity: Severity;
  status: DefectStatus;
  reporter: string | null;
  assignee: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DefectListParams {
  component_id?: string;
  wave_id?: string;
  severity?: Severity;
  status?: DefectStatus;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface WaveListParams {
  status?: WaveStatus;
  risk_level?: RiskLevel;
  sort_by?: string;
  order?: string;
}
export interface WaveSummary {
  id: string;
  name: string;
  status: string;
  progress_percent: number;
  risk_level: string;
}
export interface DashboardSummary {
  total_waves: number;
  completed_waves: number;
  total_components: number;
  migrated_components: number;
  overall_progress_percent: number;
  avg_unit_coverage: number;
  avg_integration_coverage: number;
  avg_e2e_coverage: number;
  avg_lighthouse_score: number;
  open_defects_count: number;
  p1_defects_count: number;
  p2_defects_count: number;
  waves_summary: WaveSummary[];
}