export interface ProjectResponse {
  id: string;
  project_number: string;
  name: string;
  description: string;
  source_language: string;
  target_language: string;
  repository_url: string;
  due_date: string;
  assigned_to: string;
  status: ProjectStatus;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}
export const PROJECT_STATUS_OPTIONS = ['planning', 'in_progress', 'testing', 'deployed', 'completed'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const SOURCE_LANGUAGE_OPTIONS = ['python'] as const;
export type SourceLanguage = typeof SOURCE_LANGUAGE_OPTIONS[number];
export const TARGET_LANGUAGE_OPTIONS = ['php'] as const;
export type TargetLanguage = typeof TARGET_LANGUAGE_OPTIONS[number];
export interface ProjectCreate {
  name: string;
  description?: string;
  source_language: SourceLanguage;
  target_language: TargetLanguage;
  repository_url?: string;
  due_date?: string;
  assigned_to?: string;
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  repository_url?: string;
  due_date?: string;
  assigned_to?: string;
  status?: ProjectStatus;
  completion_percentage?: number;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'due_date' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface QualityCheckResponse {
  id: string;
  project_id: string;
  project_name: string;
  check_type: CheckType;
  title: string;
  description: string;
  result: CheckResult;
  findings: string;
  score: number;
  created_at: string;
  updated_at: string;
}
export const CHECK_TYPE_OPTIONS = ['code_review', 'unit_test', 'integration_test', 'security_scan', 'performance_test'] as const;
export type CheckType = typeof CHECK_TYPE_OPTIONS[number];
export const CHECK_RESULT_OPTIONS = ['passed', 'failed', 'pending', 'in_progress'] as const;
export type CheckResult = typeof CHECK_RESULT_OPTIONS[number];
export interface QualityCheckCreate {
  project_id: string;
  check_type: CheckType;
  title: string;
  description?: string;
  findings?: string;
}
export interface QualityCheckUpdate {
  title?: string;
  description?: string;
  result?: CheckResult;
  findings?: string;
  score?: number;
}
export interface QualityCheckListParams {
  project_id?: string;
  check_type?: CheckType;
  result?: CheckResult;
  sort_by?: 'created_at' | 'check_type' | 'result';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface QualityCheckListResponse {
  items: QualityCheckResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface SupportTicketResponse {
  id: string;
  ticket_number: string;
  project_id: string;
  project_name: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  reported_by: string;
  assigned_to: string;
  resolution_notes: string;
  created_at: string;
  updated_at: string;
}
export const TICKET_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TicketPriority = typeof TICKET_PRIORITY_OPTIONS[number];
export const TICKET_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type TicketStatus = typeof TICKET_STATUS_OPTIONS[number];
export interface SupportTicketCreate {
  project_id: string;
  title: string;
  description?: string;
  priority: TicketPriority;
  reported_by?: string;
}
export interface SupportTicketUpdate {
  title?: string;
  description?: string;
  priority?: TicketPriority;
  status?: TicketStatus;
  resolution_notes?: string;
  assigned_to?: string;
}
export interface SupportTicketListParams {
  project_id?: string;
  search?: string;
  priority?: TicketPriority;
  status?: TicketStatus;
  sort_by?: 'created_at' | 'priority' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SupportTicketListResponse {
  items: SupportTicketResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_projects: number;
  projects_in_progress: number;
  projects_completed: number;
  total_quality_checks: number;
  checks_passed: number;
  checks_failed: number;
  open_tickets: number;
  critical_tickets: number;
}