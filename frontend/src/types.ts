export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'testing', 'verified'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['shared', 'presentational', 'container', 'feature'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const DEFECT_PRIORITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type DefectPriority = typeof DEFECT_PRIORITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface PhaseResponse {
  id: string;
  phase_number: number;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: PhaseStatus;
  progress_percent: number;
  component_count: number;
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
  progress_percent?: number;
}
export interface PhaseUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: PhaseStatus;
  progress_percent?: number;
}
export interface ComponentResponse {
  id: string;
  name: string;
  angular_path: string | null;
  react_path: string | null;
  component_type: ComponentType;
  status: ComponentStatus;
  phase_id: string;
  phase_name: string;
  test_coverage: number;
  notes: string | null;
  defect_count: number;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  angular_path?: string;
  react_path?: string;
  component_type: ComponentType;
  status?: ComponentStatus;
  phase_id: string;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  angular_path?: string;
  react_path?: string;
  component_type?: ComponentType;
  status?: ComponentStatus;
  phase_id?: string;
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
  search?: string;
  phase_id?: string;
  status?: ComponentStatus;
  component_type?: ComponentType;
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
  priority: DefectPriority;
  status: DefectStatus;
  assignee: string | null;
  reproduction_steps: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  component_id?: string;
  priority: DefectPriority;
  status?: DefectStatus;
  assignee?: string;
  reproduction_steps?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  component_id?: string;
  priority?: DefectPriority;
  status?: DefectStatus;
  assignee?: string;
  reproduction_steps?: string;
  resolution_notes?: string;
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
  priority?: DefectPriority;
  status?: DefectStatus;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardSummary {
  total_phases: number;
  completed_phases: number;
  current_phase_name: string | null;
  current_phase_progress: number | null;
  total_components: number;
  migrated_components: number;
  pending_components: number;
  in_progress_components: number;
  total_defects: number;
  open_defects: number;
  p0_defects: number;
  p1_defects: number;
  overall_progress_percent: number;
}