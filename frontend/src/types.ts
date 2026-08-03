export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];
export const MILESTONE_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'at_risk'] as const;
export type MilestoneStatus = typeof MILESTONE_STATUS_OPTIONS[number];
export const MILESTONE_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type MilestonePriority = typeof MILESTONE_PRIORITY_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['react_engineer', 'angular_engineer', 'qa_engineer', 'devops_engineer', 'ux_designer', 'tech_lead'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const CERTIFICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'certified'] as const;
export type CertificationStatus = typeof CERTIFICATION_STATUS_OPTIONS[number];
export interface PhaseResponse {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  budget: number;
  status: PhaseStatus;
  progress_percent: number;
  created_at: string;
  updated_at: string;
}
export interface PhaseCreate {
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  budget: number;
  status?: PhaseStatus;
  progress_percent?: number;
}
export interface PhaseUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  budget?: number;
  status?: PhaseStatus;
  progress_percent?: number;
}
export interface MilestoneResponse {
  id: string;
  title: string;
  description: string | null;
  phase_id: string;
  phase_name: string;
  due_date: string;
  priority: MilestonePriority;
  status: MilestoneStatus;
  assignee_id: string | null;
  assignee_name: string | null;
  acceptance_criteria: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface MilestoneCreate {
  title: string;
  description?: string;
  phase_id: string;
  due_date: string;
  priority: MilestonePriority;
  status?: MilestoneStatus;
  assignee_id?: string | null;
  acceptance_criteria?: string;
}
export interface MilestoneUpdate {
  title?: string;
  description?: string;
  phase_id?: string;
  due_date?: string;
  priority?: MilestonePriority;
  status?: MilestoneStatus;
  assignee_id?: string | null;
  acceptance_criteria?: string;
}
export interface MilestoneListResponse {
  items: MilestoneResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MilestoneListParams {
  phase_id?: string;
  status?: MilestoneStatus;
  priority?: MilestonePriority;
  search?: string;
  sort_by?: 'title' | 'due_date' | 'priority' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  certification_status: CertificationStatus;
  skills: string | null;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  certification_status?: CertificationStatus;
  skills?: string;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  certification_status?: CertificationStatus;
  skills?: string;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberListParams {
  role?: TeamRole;
  certification_status?: CertificationStatus;
  search?: string;
  sort_by?: 'name' | 'role' | 'certification_status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardSummary {
  total_phases: number;
  phases_completed: number;
  phases_in_progress: number;
  total_milestones: number;
  milestones_completed: number;
  milestones_at_risk: number;
  milestones_overdue: number;
  total_team_members: number;
  certified_members: number;
  total_budget: number;
  overall_progress_percent: number;
}
export interface PhaseListParams {
  status?: PhaseStatus;
  sort_by?: 'name' | 'start_date' | 'progress_percent' | 'budget';
  order?: 'asc' | 'desc';
}