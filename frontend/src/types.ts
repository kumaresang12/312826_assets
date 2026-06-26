export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['presentational', 'container', 'service', 'directive', 'pipe'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'verified'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface WaveCreate {
  name: string;
  description: string;
  start_date: string;
  target_end_date: string;
  status?: WaveStatus;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  target_end_date?: string;
  status?: WaveStatus;
  progress?: number;
}
export interface WaveResponse {
  id: string;
  name: string;
  description: string;
  start_date: string;
  target_end_date: string;
  status: WaveStatus;
  progress: number;
  component_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: 'name' | 'start_date' | 'progress' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ComponentCreate {
  name: string;
  angular_path: string;
  react_path?: string;
  component_type: ComponentType;
  wave_id: string;
  status?: ComponentStatus;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  angular_path?: string;
  react_path?: string;
  component_type?: ComponentType;
  wave_id?: string;
  status?: ComponentStatus;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentResponse {
  id: string;
  name: string;
  angular_path: string;
  react_path: string | null;
  component_type: ComponentType;
  wave_id: string;
  wave_name: string;
  status: ComponentStatus;
  test_coverage: number;
  notes: string | null;
  defect_count: number;
  created_at: string;
  updated_at: string;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ComponentListParams {
  search?: string;
  wave_id?: string;
  component_type?: ComponentType;
  status?: ComponentStatus;
  sort_by?: 'name' | 'component_type' | 'status' | 'test_coverage' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DefectCreate {
  title: string;
  description: string;
  severity: DefectSeverity;
  component_id: string;
  status?: DefectStatus;
  resolution_notes?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: DefectSeverity;
  component_id?: string;
  status?: DefectStatus;
  resolution_notes?: string;
}
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string;
  severity: DefectSeverity;
  component_id: string;
  component_name: string;
  status: DefectStatus;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DefectListParams {
  search?: string;
  component_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  sort_by?: 'title' | 'severity' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_waves: number;
  active_waves: number;
  total_components: number;
  migrated_components: number;
  verified_components: number;
  overall_progress: number;
  average_test_coverage: number;
  open_defects: number;
  critical_defects: number;
}