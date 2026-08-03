export const COMPONENT_STATUS_OPTIONS = ['not_started', 'in_progress', 'code_review', 'qa_testing', 'completed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_PHASE_OPTIONS = ['foundation', 'core_migration', 'feature_migration', 'optimization', 'decommission'] as const;
export type ComponentPhase = typeof COMPONENT_PHASE_OPTIONS[number];
export const COMPONENT_PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type ComponentPriority = typeof COMPONENT_PRIORITY_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['p0_critical', 'p1_high', 'p2_medium', 'p3_low'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const GATE_TYPE_OPTIONS = ['pre_migration', 'code_complete', 'pre_merge', 'production_readiness'] as const;
export type GateType = typeof GATE_TYPE_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description: string;
  status: ComponentStatus;
  phase: ComponentPhase;
  priority: ComponentPriority;
  estimated_hours: number;
  actual_hours: number;
  assigned_to: string;
  unit_test_coverage: number;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  phase: ComponentPhase;
  priority: ComponentPriority;
  estimated_hours?: number;
  assigned_to?: string;
  unit_test_coverage?: number;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  status?: ComponentStatus;
  phase?: ComponentPhase;
  priority?: ComponentPriority;
  estimated_hours?: number;
  actual_hours?: number;
  assigned_to?: string;
  unit_test_coverage?: number;
  notes?: string;
}
export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  phase?: ComponentPhase;
  priority?: ComponentPriority;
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
  description: string;
  severity: DefectSeverity;
  status: DefectStatus;
  component_id: string;
  component_name: string;
  assigned_to: string;
  steps_to_reproduce: string;
  resolution_notes: string;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  severity: DefectSeverity;
  component_id: string;
  assigned_to?: string;
  steps_to_reproduce?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  assigned_to?: string;
  resolution_notes?: string;
  steps_to_reproduce?: string;
}
export interface DefectListParams {
  search?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  component_id?: string;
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
export interface QualityGateResponse {
  id: string;
  component_id: string;
  component_name: string;
  gate_type: GateType;
  passed: boolean;
  unit_test_coverage: number;
  integration_test_coverage: number;
  lighthouse_score: number;
  bundle_size_kb: number;
  notes: string;
  checked_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityGateCreate {
  component_id: string;
  gate_type: GateType;
  passed: boolean;
  unit_test_coverage?: number;
  integration_test_coverage?: number;
  lighthouse_score?: number;
  bundle_size_kb?: number;
  notes?: string;
}
export interface QualityGateListParams {
  component_id?: string;
  gate_type?: GateType;
  passed?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface QualityGateListResponse {
  items: QualityGateResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_components: number;
  components_completed: number;
  components_in_progress: number;
  components_not_started: number;
  total_defects: number;
  open_defects: number;
  critical_defects: number;
  quality_gates_passed: number;
  quality_gates_failed: number;
  avg_unit_test_coverage: number;
}