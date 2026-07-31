export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'deployed', 'completed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const GATE_TYPE_OPTIONS = ['functional_parity', 'test_coverage', 'accessibility', 'performance', 'security', 'bundle_size', 'e2e_tests', 'code_review'] as const;
export type GateType = typeof GATE_TYPE_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['critical', 'major', 'minor', 'trivial'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  priority: Priority;
  status?: ComponentStatus;
  original_bundle_size_kb?: number;
  target_bundle_size_kb?: number;
  assigned_team?: string;
  rollout_percentage?: number;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  priority?: Priority;
  status?: ComponentStatus;
  original_bundle_size_kb?: number;
  target_bundle_size_kb?: number;
  current_bundle_size_kb?: number;
  assigned_team?: string;
  rollout_percentage?: number;
  lighthouse_score?: number;
  test_coverage_percent?: number;
}

export interface ComponentResponse {
  id: string;
  name: string;
  description?: string;
  priority: Priority;
  status: ComponentStatus;
  original_bundle_size_kb?: number;
  target_bundle_size_kb?: number;
  current_bundle_size_kb: number | null;
  assigned_team?: string;
  rollout_percentage: number;
  lighthouse_score: number | null;
  test_coverage_percent: number | null;
  quality_gates_passed: number;
  quality_gates_total: number;
  created_at: string;
  updated_at: string;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  priority?: Priority;
  sort_by?: 'name' | 'priority' | 'status' | 'created_at';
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

export interface ComponentStats {
  total_components: number;
  by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    deployed: number;
    completed: number;
  };
  by_priority: {
    P0: number;
    P1: number;
    P2: number;
    P3: number;
  };
  avg_test_coverage: number;
  avg_lighthouse_score: number;
}

export interface QualityGateCreate {
  component_id: string;
  gate_type: GateType;
  score: number;
  threshold: number;
  passed: boolean;
  notes?: string;
}

export interface QualityGateResponse {
  id: string;
  component_id: string;
  component_name: string;
  gate_type: GateType;
  score: number;
  threshold: number;
  passed: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface QualityGateListParams {
  component_id?: string;
  gate_type?: GateType;
  passed?: boolean;
  sort_by?: 'gate_type' | 'created_at' | 'score';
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

export interface DefectCreate {
  title: string;
  description?: string;
  component_id: string;
  severity: DefectSeverity;
  status?: DefectStatus;
  reported_by?: string;
  assigned_to?: string;
}

export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  assigned_to?: string;
  resolution_notes?: string;
}

export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description?: string;
  component_id: string;
  component_name: string;
  severity: DefectSeverity;
  status: DefectStatus;
  reported_by?: string;
  assigned_to: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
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

export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DefectStats {
  total_defects: number;
  open_defects: number;
  by_severity: {
    critical: number;
    major: number;
    minor: number;
    trivial: number;
  };
  by_status: {
    open: number;
    in_progress: number;
    resolved: number;
    closed: number;
  };
  escape_rate_percent: number;
}