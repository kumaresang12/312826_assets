export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const MODULE_PHASE_OPTIONS = ['phase_1', 'phase_2', 'phase_3', 'phase_4'] as const;
export type ModulePhase = typeof MODULE_PHASE_OPTIONS[number];
export const RISK_LEVEL_OPTIONS = ['low', 'medium', 'high'] as const;
export type RiskLevel = typeof RISK_LEVEL_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['engineer', 'senior_engineer', 'tech_lead', 'contractor', 'architect'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const AVAILABILITY_OPTIONS = ['available', 'partially_available', 'unavailable'] as const;
export type Availability = typeof AVAILABILITY_OPTIONS[number];
export const PROFICIENCY_OPTIONS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
export type Proficiency = typeof PROFICIENCY_OPTIONS[number];
export const RISK_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type RiskSeverity = typeof RISK_SEVERITY_OPTIONS[number];
export const RISK_STATUS_OPTIONS = ['identified', 'mitigating', 'resolved', 'accepted'] as const;
export type RiskStatus = typeof RISK_STATUS_OPTIONS[number];

export interface ModuleResponse {
  id: string;
  name: string;
  description: string;
  phase: ModulePhase;
  status: ModuleStatus;
  risk_level: RiskLevel;
  progress_percent: number;
  target_date: string;
  assigned_member_id: string | null;
  assigned_member_name: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  phase: ModulePhase;
  status?: ModuleStatus;
  risk_level: RiskLevel;
  progress_percent?: number;
  target_date?: string;
  assigned_member_id?: string | null;
  notes?: string;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  phase?: ModulePhase;
  status?: ModuleStatus;
  risk_level?: RiskLevel;
  progress_percent?: number;
  target_date?: string;
  assigned_member_id?: string | null;
  notes?: string;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: ModulePhase;
  risk_level?: RiskLevel;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  availability: Availability;
  skills: string;
  react_proficiency: Proficiency;
  training_completed: boolean;
  assigned_modules_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  availability?: Availability;
  skills?: string;
  react_proficiency?: Proficiency;
  training_completed?: boolean;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  availability?: Availability;
  skills?: string;
  react_proficiency?: Proficiency;
  training_completed?: boolean;
}
export interface TeamMemberListParams {
  search?: string;
  role?: TeamRole;
  availability?: Availability;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RiskResponse {
  id: string;
  title: string;
  description: string;
  severity: RiskSeverity;
  status: RiskStatus;
  probability: number;
  impact: number;
  risk_score: number;
  mitigation_strategy: string;
  owner_id: string | null;
  owner_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface RiskCreate {
  title: string;
  description?: string;
  severity: RiskSeverity;
  status?: RiskStatus;
  probability: number;
  impact: number;
  mitigation_strategy?: string;
  owner_id?: string | null;
}
export interface RiskUpdate {
  title?: string;
  description?: string;
  severity?: RiskSeverity;
  status?: RiskStatus;
  probability?: number;
  impact?: number;
  mitigation_strategy?: string;
  owner_id?: string | null;
}
export interface RiskListParams {
  search?: string;
  severity?: RiskSeverity;
  status?: RiskStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RiskListResponse {
  items: RiskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_modules: number;
  modules_completed: number;
  modules_in_progress: number;
  modules_blocked: number;
  overall_progress_percent: number;
  total_team_members: number;
  available_members: number;
  training_completed_count: number;
  active_risks: number;
  critical_risks: number;
  modules_by_phase: {
    phase_1: number;
    phase_2: number;
    phase_3: number;
    phase_4: number;
  };
}