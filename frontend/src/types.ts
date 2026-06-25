export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'on_hold'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const RISK_LEVEL_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type RiskLevel = typeof RISK_LEVEL_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['page', 'widget', 'form', 'table', 'modal', 'navigation'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed', 'wont_fix'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface MigrationWaveResponse {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  target_end_date: string;
  actual_end_date: string | null;
  status: WaveStatus;
  risk_level: RiskLevel;
  component_count: number;
  created_at: string;
  updated_at: string;
}
export interface MigrationWaveCreate {
  name: string;
  description?: string;
  start_date: string;
  target_end_date: string;
  status?: WaveStatus;
  risk_level?: RiskLevel;
}
export interface MigrationWaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  target_end_date?: string;
  actual_end_date?: string | null;
  status?: WaveStatus;
  risk_level?: RiskLevel;
}
export interface MigrationWaveListParams {
  search?: string;
  status?: WaveStatus;
  risk_level?: RiskLevel;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MigrationWaveListResponse {
  items: MigrationWaveResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  component_type: ComponentType;
  legacy_path: string | null;
  wave_id: string;
  wave_name: string;
  status: ComponentStatus;
  priority: number;
  analytics_integrated: boolean;
  notes: string | null;
  defect_count: number;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  component_type: ComponentType;
  legacy_path?: string;
  wave_id: string;
  status?: ComponentStatus;
  priority?: number;
  analytics_integrated?: boolean;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  component_type?: ComponentType;
  legacy_path?: string;
  wave_id?: string;
  status?: ComponentStatus;
  priority?: number;
  analytics_integrated?: boolean;
  notes?: string;
}
export interface ComponentListParams {
  search?: string;
  wave_id?: string;
  status?: ComponentStatus;
  component_type?: ComponentType;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string | null;
  component_id: string;
  component_name: string;
  severity: DefectSeverity;
  status: DefectStatus;
  reported_by: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  component_id: string;
  severity: DefectSeverity;
  status?: DefectStatus;
  reported_by?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  component_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  reported_by?: string;
  resolution_notes?: string;
}
export interface DefectListParams {
  search?: string;
  component_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_waves: number;
  waves_in_progress: number;
  waves_completed: number;
  total_components: number;
  components_completed: number;
  components_blocked: number;
  analytics_integrated_count: number;
  total_defects: number;
  open_defects: number;
  critical_defects: number;
  high_risk_waves: number;
}