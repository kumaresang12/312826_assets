export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'tested', 'deployed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['ui_component', 'route', 'dashboard', 'form', 'admin_panel', 'realtime_module'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const RISK_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type RiskSeverity = typeof RISK_SEVERITY_OPTIONS[number];
export const RISK_STATUS_OPTIONS = ['identified', 'mitigating', 'resolved', 'accepted'] as const;
export type RiskStatus = typeof RISK_STATUS_OPTIONS[number];
export interface PhaseCreate {
  phase_number: number;
  name: string;
  description: string;
  budget: number;
  start_date: string;
  end_date: string;
  key_deliverables?: string;
}
export interface PhaseUpdate {
  name?: string;
  description?: string;
  budget?: number;
  budget_spent?: number;
  start_date?: string;
  end_date?: string;
  status?: PhaseStatus;
  progress_percent?: number;
  key_deliverables?: string;
}
export interface PhaseResponse {
  id: string;
  phase_number: number;
  name: string;
  description: string;
  budget: number;
  budget_spent: number;
  start_date: string;
  end_date: string;
  status: PhaseStatus;
  progress_percent: number;
  key_deliverables: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  component_type: ComponentType;
  phase_id: string;
  angular_path?: string;
  react_path?: string;
  complexity?: Complexity;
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
  complexity?: Complexity;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentResponse {
  id: string;
  name: string;
  component_type: ComponentType;
  phase_id: string;
  phase_name: string | null;
  angular_path: string | null;
  react_path: string | null;
  status: ComponentStatus;
  complexity: Complexity | null;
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
export interface RiskCreate {
  title: string;
  description: string;
  severity: RiskSeverity;
  phase_id?: string;
  mitigation_plan?: string;
  owner?: string;
}
export interface RiskUpdate {
  title?: string;
  description?: string;
  severity?: RiskSeverity;
  status?: RiskStatus;
  phase_id?: string;
  mitigation_plan?: string;
  owner?: string;
}
export interface RiskResponse {
  id: string;
  title: string;
  description: string;
  severity: RiskSeverity;
  status: RiskStatus;
  phase_id: string | null;
  phase_name: string | null;
  mitigation_plan: string | null;
  owner: string | null;
  created_at: string;
  updated_at: string;
}
export interface RiskListResponse {
  items: RiskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_phases: number;
  completed_phases: number;
  total_components: number;
  migrated_components: number;
  total_budget: number;
  budget_spent: number;
  active_risks: number;
  critical_risks: number;
  overall_progress_percent: number;
}
export interface PhaseListParams {
  status?: string;
  sort_by?: string;
  order?: string;
}
export interface ComponentListParams {
  phase_id?: string;
  status?: string;
  component_type?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface RiskListParams {
  phase_id?: string;
  severity?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}