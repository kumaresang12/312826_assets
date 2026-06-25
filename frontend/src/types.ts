export const STATUS_OPTIONS = ['not_started', 'in_progress', 'parallel_run', 'completed', 'rollback'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const EVENT_TYPE_OPTIONS = ['deployment', 'incident', 'checkpoint', 'rollback', 'cutover'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];
export const OUTCOME_OPTIONS = ['success', 'failure', 'pending'] as const;
export type Outcome = typeof OUTCOME_OPTIONS[number];
export const ROLE_OPTIONS = ['developer', 'tech_lead', 'architect', 'devops', 'qa'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const ONBOARDING_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type OnboardingStatus = typeof ONBOARDING_STATUS_OPTIONS[number];
export interface ServiceResponse {
  id: string;
  name: string;
  description: string | null;
  wave: number;
  complexity: Complexity;
  status: Status;
  estimated_loc: number;
  java_repo_url: string | null;
  python_repo_url: string | null;
  owner_name: string | null;
  parity_score: number | null;
  test_coverage: number | null;
  traffic_percentage: number;
  created_at: string;
  updated_at: string;
}
export interface ServiceCreate {
  name: string;
  description?: string;
  wave: number;
  complexity: Complexity;
  estimated_loc: number;
  java_repo_url?: string;
  python_repo_url?: string;
  owner_name?: string;
}
export interface ServiceUpdate {
  name?: string;
  description?: string;
  wave?: number;
  complexity?: Complexity;
  status?: Status;
  estimated_loc?: number;
  java_repo_url?: string;
  python_repo_url?: string;
  owner_name?: string;
  parity_score?: number;
  test_coverage?: number;
  traffic_percentage?: number;
}
export interface ServiceListParams {
  search?: string;
  status?: Status;
  wave?: number;
  complexity?: Complexity;
  sort_by?: 'name' | 'wave' | 'status' | 'parity_score' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ServiceListResponse {
  items: ServiceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MigrationEventResponse {
  id: string;
  service_id: string;
  service_name: string;
  event_type: EventType;
  event_date: string;
  title: string;
  description: string | null;
  outcome: Outcome;
  created_at: string;
  updated_at: string;
}
export interface MigrationEventCreate {
  service_id: string;
  event_type: EventType;
  event_date: string;
  title: string;
  description?: string;
  outcome?: Outcome;
}
export interface MigrationEventUpdate {
  event_type?: EventType;
  event_date?: string;
  title?: string;
  description?: string;
  outcome?: Outcome;
}
export interface MigrationEventListParams {
  service_id?: string;
  event_type?: EventType;
  sort_by?: 'event_date' | 'event_type' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MigrationEventListResponse {
  items: MigrationEventResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  onboarding_status: OnboardingStatus;
  python_experience_years: number | null;
  satisfaction_score: number | null;
  assigned_services: string[];
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  python_experience_years?: number;
  assigned_services?: string[];
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  onboarding_status?: OnboardingStatus;
  python_experience_years?: number;
  satisfaction_score?: number;
  assigned_services?: string[];
}
export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  onboarding_status?: OnboardingStatus;
  sort_by?: 'name' | 'role' | 'onboarding_status' | 'created_at';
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
export interface DashboardSummary {
  total_services: number;
  services_completed: number;
  services_in_progress: number;
  services_not_started: number;
  services_in_parallel_run: number;
  average_parity_score: number | null;
  average_test_coverage: number | null;
  total_team_members: number;
  team_onboarded: number;
  recent_events_count: number;
  incidents_this_week: number;
}