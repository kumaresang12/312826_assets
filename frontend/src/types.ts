export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'on_hold'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const WAVE_STATUS_OPTIONS = ['planned', 'active', 'completed', 'cancelled'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string;
  priority: Priority;
  status: ApplicationStatus;
  wave_id: string | null;
  wave_name: string | null;
  owner: string;
  repository_url: string | null;
  estimated_effort_days: number | null;
  completion_percentage: number;
  defect_count: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description: string;
  priority: Priority;
  wave_id?: string | null;
  owner?: string;
  repository_url?: string | null;
  estimated_effort_days?: number | null;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  priority?: Priority;
  status?: ApplicationStatus;
  wave_id?: string | null;
  owner?: string;
  repository_url?: string | null;
  estimated_effort_days?: number | null;
  completion_percentage?: number;
}
export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  wave_id?: string;
  priority?: Priority;
  sort_by?: 'name' | 'priority' | 'status' | 'created_at';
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
export interface WaveResponse {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  application_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  name: string;
  description?: string | null;
  start_date: string;
  end_date: string;
}
export interface WaveUpdate {
  name?: string;
  description?: string | null;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
}
export interface WaveListParams {
  search?: string;
  status?: WaveStatus;
  sort_by?: 'name' | 'start_date' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WaveListResponse {
  items: WaveResponse[];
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
  severity: Severity;
  status: DefectStatus;
  reported_by: string | null;
  assigned_to: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description: string;
  application_id: string;
  severity: Severity;
  reported_by?: string | null;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: DefectStatus;
  resolution_notes?: string | null;
  assigned_to?: string | null;
}
export interface DefectListParams {
  search?: string;
  application_id?: string;
  severity?: Severity;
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
export interface DashboardStats {
  total_applications: number;
  completed_applications: number;
  in_progress_applications: number;
  pending_applications: number;
  total_waves: number;
  active_waves: number;
  open_defects: number;
  critical_defects: number;
  overall_completion_percentage: number;
}