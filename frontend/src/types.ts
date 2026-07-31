export interface PhaseCreate {
  phase_number: number;
  name: string;
  description: string;
  target_components: number;
  target_coverage?: number;
  start_date: string;
  end_date: string;
}
export interface PhaseUpdate {
  name?: string;
  description?: string;
  target_components?: number;
  target_coverage?: number;
  status?: PhaseStatus;
  start_date?: string;
  end_date?: string;
}
export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];
export interface PhaseResponse {
  id: string;
  phase_number: number;
  name: string;
  description: string;
  target_components: number;
  completed_components: number;
  target_coverage: number;
  status: PhaseStatus;
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  angular_path: string;
  react_path?: string;
  phase_id: string;
  complexity: ComponentComplexity;
  estimated_hours?: number;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  react_path?: string;
  phase_id?: string;
  complexity?: ComponentComplexity;
  status?: ComponentStatus;
  estimated_hours?: number;
  actual_hours?: number;
  test_coverage?: number;
  notes?: string;
}
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type ComponentComplexity = typeof COMPONENT_COMPLEXITY_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  angular_path: string;
  react_path: string | null;
  phase_id: string;
  phase_name: string;
  complexity: ComponentComplexity;
  status: ComponentStatus;
  estimated_hours: number | null;
  actual_hours: number | null;
  test_coverage: number | null;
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
  search?: string;
  phase_id?: string;
  status?: ComponentStatus;
  complexity?: ComponentComplexity;
  sort_by?: 'name' | 'status' | 'complexity' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DefectCreate {
  title: string;
  description: string;
  component_id?: string;
  severity: DefectSeverity;
  reported_by?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  component_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  assigned_to?: string;
  resolution_notes?: string;
}
export const DEFECT_SEVERITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string;
  component_id: string | null;
  component_name: string | null;
  severity: DefectSeverity;
  status: DefectStatus;
  reported_by: string | null;
  assigned_to: string | null;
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
  search?: string;
  component_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  sort_by?: 'defect_number' | 'severity' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_components: number;
  completed_components: number;
  in_progress_components: number;
  pending_components: number;
  overall_progress_percent: number;
  open_defects: number;
  p0_defects: number;
  average_test_coverage: number;
  current_phase_number: number;
  current_phase_name: string;
}
export interface PhaseListParams {
  status?: PhaseStatus;
  sort_by?: 'phase_number' | 'name' | 'start_date';
  order?: 'asc' | 'desc';
}