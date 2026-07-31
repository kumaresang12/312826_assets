export const WAVE_OPTIONS = ['wave_1', 'wave_2', 'wave_3', 'wave_4'] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'rolled_back'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const CATEGORY_OPTIONS = ['customer_portal', 'internal_tool', 'admin_dashboard', 'legacy'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const DEFECT_PRIORITY_OPTIONS = ['p0_critical', 'p1_high', 'p2_medium', 'p3_low'] as const;
export type DefectPriority = typeof DEFECT_PRIORITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const QUALITY_GATE_STATUS_OPTIONS = ['pending', 'passed', 'failed'] as const;
export type QualityGateStatus = typeof QUALITY_GATE_STATUS_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  wave: Wave;
  category: Category;
  status: ApplicationStatus;
  progress_percentage: number;
  unit_test_coverage: number | null;
  integration_test_coverage: number | null;
  e2e_test_coverage: number | null;
  bundle_size_kb: number | null;
  tech_lead: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  wave: Wave;
  category: Category;
  status?: ApplicationStatus;
  progress_percentage?: number;
  unit_test_coverage?: number;
  integration_test_coverage?: number;
  e2e_test_coverage?: number;
  bundle_size_kb?: number;
  tech_lead?: string;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  wave?: Wave;
  category?: Category;
  status?: ApplicationStatus;
  progress_percentage?: number;
  unit_test_coverage?: number;
  integration_test_coverage?: number;
  e2e_test_coverage?: number;
  bundle_size_kb?: number;
  tech_lead?: string;
}
export interface ApplicationListParams {
  search?: string;
  wave?: Wave;
  status?: ApplicationStatus;
  category?: Category;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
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
  application_id: string;
  application_name: string;
  priority: DefectPriority;
  status: DefectStatus;
  assigned_to: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  application_id: string;
  priority: DefectPriority;
  status?: DefectStatus;
  assigned_to?: string;
  resolution_notes?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  priority?: DefectPriority;
  status?: DefectStatus;
  assigned_to?: string;
  resolution_notes?: string;
}
export interface DefectListParams {
  search?: string;
  application_id?: string;
  priority?: DefectPriority;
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
export interface QualityGateResponse {
  id: string;
  gate_number: number;
  name: string;
  description: string | null;
  target_month: number;
  status: QualityGateStatus;
  criteria: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface QualityGateCreate {
  gate_number: number;
  name: string;
  description?: string;
  target_month: number;
  status?: QualityGateStatus;
  criteria?: string;
  notes?: string;
}
export interface QualityGateUpdate {
  name?: string;
  description?: string;
  target_month?: number;
  status?: QualityGateStatus;
  criteria?: string;
  notes?: string;
}
export interface QualityGateListParams {
  status?: QualityGateStatus;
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
export interface DashboardSummary {
  total_applications: number;
  completed_applications: number;
  in_progress_applications: number;
  overall_progress_percentage: number;
  open_defects: number;
  critical_defects: number;
  passed_quality_gates: number;
  total_quality_gates: number;
  avg_unit_test_coverage: number | null;
  avg_integration_test_coverage: number | null;
  avg_e2e_test_coverage: number | null;
}