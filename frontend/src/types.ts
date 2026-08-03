export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'rolled_back'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const PHASE_OPTIONS = [0, 1, 2, 3, 4] as const;
export type Phase = typeof PHASE_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['architect', 'senior_engineer', 'mid_engineer', 'junior_engineer', 'qa_engineer'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const SKILL_LEVEL_OPTIONS = ['angular_only', 'learning_react', 'react_proficient', 'react_expert'] as const;
export type SkillLevel = typeof SKILL_LEVEL_OPTIONS[number];
export const RISK_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type RiskSeverity = typeof RISK_SEVERITY_OPTIONS[number];
export const RISK_STATUS_OPTIONS = ['identified', 'mitigating', 'resolved', 'accepted'] as const;
export type RiskStatus = typeof RISK_STATUS_OPTIONS[number];

export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  phase: number;
  status: ModuleStatus;
  progress_percent: number;
  rollout_percent: number;
  target_start_week: number | null;
  target_end_week: number | null;
  assigned_member_id: string | null;
  assigned_member_name: string | null;
  test_coverage_percent: number;
  bundle_size_kb: number | null;
  lighthouse_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface ModuleCreate {
  name: string;
  description?: string;
  phase: number;
  status: ModuleStatus;
  progress_percent?: number;
  rollout_percent?: number;
  target_start_week?: number;
  target_end_week?: number;
  assigned_member_id?: string | null;
  test_coverage_percent?: number;
  bundle_size_kb?: number | null;
  lighthouse_score?: number | null;
}

export interface ModuleUpdate {
  name?: string;
  description?: string;
  phase?: number;
  status?: ModuleStatus;
  progress_percent?: number;
  rollout_percent?: number;
  target_start_week?: number;
  target_end_week?: number;
  assigned_member_id?: string | null;
  test_coverage_percent?: number;
  bundle_size_kb?: number | null;
  lighthouse_score?: number | null;
}

export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: number;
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
  skill_level: SkillLevel;
  allocation_percent: number;
  pair_programming_hours_week: number;
  training_completed: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  skill_level: SkillLevel;
  allocation_percent?: number;
  pair_programming_hours_week?: number;
  training_completed?: boolean;
  notes?: string | null;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  skill_level?: SkillLevel;
  allocation_percent?: number;
  pair_programming_hours_week?: number;
  training_completed?: boolean;
  notes?: string | null;
}

export interface TeamMemberListParams {
  search?: string;
  role?: TeamRole;
  skill_level?: SkillLevel;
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
  description: string | null;
  severity: RiskSeverity;
  status: RiskStatus;
  mitigation_plan: string | null;
  module_id: string | null;
  module_name: string | null;
  owner_member_id: string | null;
  owner_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface RiskCreate {
  title: string;
  description?: string;
  severity: RiskSeverity;
  status: RiskStatus;
  mitigation_plan?: string | null;
  module_id?: string | null;
  owner_member_id?: string | null;
}

export interface RiskUpdate {
  title?: string;
  description?: string;
  severity?: RiskSeverity;
  status?: RiskStatus;
  mitigation_plan?: string | null;
  module_id?: string | null;
  owner_member_id?: string | null;
}

export interface RiskListParams {
  search?: string;
  severity?: RiskSeverity;
  status?: RiskStatus;
  module_id?: string;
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
  modules_not_started: number;
  overall_progress_percent: number;
  current_phase: number;
  total_team_members: number;
  team_trained_count: number;
  average_test_coverage: number;
  open_risks_count: number;
  critical_risks_count: number;
}