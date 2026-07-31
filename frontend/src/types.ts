export const APP_TYPE_OPTIONS = ['customer_portal', 'admin_dashboard', 'internal_tool', 'mobile_web'] as const;
export type AppType = typeof APP_TYPE_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'on_hold'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'code_review', 'testing', 'completed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const SEVERITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string;
  app_type: AppType;
  status: ApplicationStatus;
  angular_version: string;
  total_components: number;
  migrated_components: number;
  progress_percentage: number;
  target_completion_date: string;
  tech_lead: string;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  app_type: AppType;
  angular_version?: string;
  total_components?: number;
  target_completion_date?: string;
  tech_lead?: string;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  app_type?: AppType;
  status?: ApplicationStatus;
  angular_version?: string;
  total_components?: number;
  progress_percentage?: number;
  target_completion_date?: string;
  tech_lead?: string;
}
export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  app_type?: AppType;
  sort_by?: string;
  order?: string;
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
export interface ComponentResponse {
  id: string;
  name: string;
  description: string;
  application_id: string;
  application_name: string;
  angular_path: string;
  react_path: string;
  complexity: Complexity;
  status: ComponentStatus;
  phase: number;
  estimated_hours: number;
  actual_hours: number;
  test_coverage: number;
  assigned_to: string;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  application_id: string;
  angular_path?: string;
  react_path?: string;
  complexity: Complexity;
  phase?: number;
  estimated_hours?: number;
  assigned_to?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  complexity?: Complexity;
  status?: ComponentStatus;
  phase?: number;
  estimated_hours?: number;
  actual_hours?: number;
  test_coverage?: number;
  assigned_to?: string;
}
export interface ComponentListParams {
  search?: string;
  application_id?: string;
  status?: ComponentStatus;
  complexity?: Complexity;
  phase?: number;
  sort_by?: string;
  order?: string;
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
  application_id: string;
  application_name: string;
  component_id: string;
  component_name: string;
  severity: Severity;
  status: DefectStatus;
  reported_by: string;
  assigned_to: string;
  resolution_notes: string;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  application_id: string;
  component_id?: string;
  severity: Severity;
  reported_by?: string;
  assigned_to?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  component_id?: string;
  severity?: Severity;
  status?: DefectStatus;
  assigned_to?: string;
  resolution_notes?: string;
}
export interface DefectListParams {
  search?: string;
  application_id?: string;
  component_id?: string;
  severity?: Severity;
  status?: DefectStatus;
  sort_by?: string;
  order?: string;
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
export interface StatusCount {
  status: string;
  count: number;
}
export interface SeverityCount {
  severity: string;
  count: number;
}
export interface DashboardStats {
  total_applications: number;
  completed_applications: number;
  total_components: number;
  migrated_components: number;
  overall_progress_percentage: number;
  open_defects: number;
  p0_defects: number;
  p1_defects: number;
  avg_test_coverage: number;
  applications_by_status: StatusCount[];
  defects_by_severity: SeverityCount[];
}