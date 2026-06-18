export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'parallel_run', 'migrated', 'rolled_back'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const APPLICATION_PRIORITY_OPTIONS = ['pilot', 'core', 'enterprise'] as const;
export type ApplicationPriority = typeof APPLICATION_PRIORITY_OPTIONS[number];
export const MILESTONE_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'overdue'] as const;
export type MilestoneStatus = typeof MILESTONE_STATUS_OPTIONS[number];
export const TEAM_MEMBER_ROLE_OPTIONS = ['developer', 'architect', 'tech_lead', 'devops', 'qa', 'product_owner'] as const;
export type TeamMemberRole = typeof TEAM_MEMBER_ROLE_OPTIONS[number];
export const TRAINING_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type TrainingStatus = typeof TRAINING_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'uat', 'regression', 'performance'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'blocked', 'in_progress'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  priority: ApplicationPriority;
  status: ApplicationStatus;
  java_version: string | null;
  target_python_version: string;
  estimated_loc: number | null;
  team_size: number | null;
  target_date: string;
  owner_name: string | null;
  owner_email: string | null;
  migration_progress: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  priority: ApplicationPriority;
  java_version?: string;
  target_python_version?: string;
  estimated_loc?: number;
  team_size?: number;
  target_date: string;
  owner_name?: string;
  owner_email?: string;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  priority?: ApplicationPriority;
  status?: ApplicationStatus;
  java_version?: string;
  target_python_version?: string;
  estimated_loc?: number;
  team_size?: number;
  target_date?: string;
  owner_name?: string;
  owner_email?: string;
  migration_progress?: number;
}
export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  priority?: ApplicationPriority;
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
export interface MilestoneResponse {
  id: string;
  application_id: string;
  name: string;
  description: string | null;
  due_date: string;
  status: MilestoneStatus;
  created_at: string;
  updated_at: string;
}
export interface MilestoneCreate {
  name: string;
  description?: string;
  due_date: string;
}
export interface MilestoneUpdate {
  name?: string;
  description?: string;
  due_date?: string;
  status?: MilestoneStatus;
}
export interface MilestoneListResponse {
  items: MilestoneResponse[];
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamMemberRole;
  java_experience_years: number | null;
  python_experience_years: number;
  training_status: TrainingStatus;
  training_progress: number;
  modules_completed: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamMemberRole;
  java_experience_years?: number;
  python_experience_years?: number;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamMemberRole;
  java_experience_years?: number;
  python_experience_years?: number;
  training_status?: TrainingStatus;
  training_progress?: number;
  modules_completed?: number;
}
export interface TeamMemberListParams {
  search?: string;
  role?: TeamMemberRole;
  training_status?: TrainingStatus;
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
export interface TestResultResponse {
  id: string;
  application_id: string;
  application_name: string;
  test_type: TestType;
  test_suite_name: string;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  blocked_tests: number;
  pass_rate: number;
  result: TestResult;
  notes: string | null;
  executed_at: string;
  created_at: string;
  updated_at: string;
}
export interface TestResultCreate {
  application_id: string;
  test_type: TestType;
  test_suite_name: string;
  total_tests: number;
  passed_tests?: number;
  failed_tests?: number;
  blocked_tests?: number;
  notes?: string;
}
export interface TestResultUpdate {
  test_suite_name?: string;
  total_tests?: number;
  passed_tests?: number;
  failed_tests?: number;
  blocked_tests?: number;
  result?: TestResult;
  notes?: string;
}
export interface TestResultListParams {
  application_id?: string;
  test_type?: TestType;
  result?: TestResult;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestResultListResponse {
  items: TestResultResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_applications: number;
  applications_by_status: Record<string, number>;
  applications_by_priority: Record<string, number>;
  overall_migration_progress: number;
  total_team_members: number;
  training_completion_rate: number;
  average_uat_pass_rate: number;
  applications_at_risk: number;
}