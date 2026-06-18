export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'rollback'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const WAVE_STATUS_OPTIONS = ['planned', 'active', 'completed', 'cancelled'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const ISSUE_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];
export const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string;
  repository_url: string | null;
  priority: Priority;
  status: ApplicationStatus;
  wave_id: string | null;
  wave_name: string | null;
  target_date: string | null;
  owner_name: string | null;
  notes: string | null;
  completion_percentage: number;
  open_issues_count: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description: string;
  repository_url?: string | null;
  priority: Priority;
  wave_id?: string | null;
  target_date?: string | null;
  owner_name?: string | null;
  notes?: string | null;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  repository_url?: string | null;
  priority?: Priority;
  status?: ApplicationStatus;
  wave_id?: string | null;
  target_date?: string | null;
  owner_name?: string | null;
  notes?: string | null;
  completion_percentage?: number;
}
export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  wave_id?: string;
  priority?: Priority;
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
export interface WaveResponse {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  application_count: number;
  completed_count: number;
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
  sort_by?: string;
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
export interface IssueResponse {
  id: string;
  issue_number: string;
  title: string;
  description: string;
  application_id: string;
  application_name: string;
  severity: Severity;
  status: IssueStatus;
  reported_by: string | null;
  assigned_to: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface IssueCreate {
  title: string;
  description: string;
  application_id: string;
  severity: Severity;
  reported_by?: string | null;
  assigned_to?: string | null;
}
export interface IssueUpdate {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: IssueStatus;
  reported_by?: string | null;
  assigned_to?: string | null;
  resolution_notes?: string | null;
}
export interface IssueListParams {
  search?: string;
  application_id?: string;
  status?: IssueStatus;
  severity?: Severity;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface IssueListResponse {
  items: IssueResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_applications: number;
  applications_pending: number;
  applications_in_progress: number;
  applications_testing: number;
  applications_completed: number;
  applications_rollback: number;
  total_waves: number;
  active_waves: number;
  total_issues: number;
  open_issues: number;
  critical_issues: number;
}