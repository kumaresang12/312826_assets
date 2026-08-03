export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'testing', 'deployed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['atom', 'molecule', 'organism', 'page'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface PhaseResponse {
  id: string;
  phase_number: number;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: PhaseStatus;
  target_components: number;
  migrated_components: number;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}
export interface PhaseCreate {
  phase_number: number;
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  status?: PhaseStatus;
  target_components?: number;
}
export interface PhaseUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: PhaseStatus;
  target_components?: number;
}
export interface ComponentResponse {
  id: string;
  name: string;
  component_type: ComponentType;
  phase_id: string;
  phase_name: string;
  angular_path: string | null;
  react_path: string | null;
  status: ComponentStatus;
  test_coverage: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  component_type: ComponentType;
  phase_id: string;
  angular_path?: string;
  react_path?: string;
  status?: ComponentStatus;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  component_type?: ComponentType;
  phase_id?: string;
  angular_path?: string;
  react_path?: string;
  status?: ComponentStatus;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComponentListParams {
  phase_id?: string;
  status?: ComponentStatus;
  component_type?: ComponentType;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string | null;
  component_id: string | null;
  component_name: string | null;
  severity: DefectSeverity;
  status: DefectStatus;
  assignee: string | null;
  root_cause: string | null;
  resolution: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  component_id?: string | null;
  severity: DefectSeverity;
  status?: DefectStatus;
  assignee?: string;
  root_cause?: string;
  resolution?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  component_id?: string | null;
  severity?: DefectSeverity;
  status?: DefectStatus;
  assignee?: string;
  root_cause?: string;
  resolution?: string;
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
  severity?: DefectSeverity;
  status?: DefectStatus;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardSummary {
  total_phases: number;
  completed_phases: number;
  total_components: number;
  migrated_components: number;
  overall_progress: number;
  average_test_coverage: number;
  open_defects: number;
  p0_defects: number;
  p1_defects: number;
}
export interface PhaseListParams {
  status?: PhaseStatus;
  sort_by?: string;
  order?: string;
}