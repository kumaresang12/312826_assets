export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'on_hold'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'migrated', 'validated', 'retired'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const TIER_OPTIONS = ['tier_1', 'tier_2', 'tier_3'] as const;
export type Tier = typeof TIER_OPTIONS[number];
export const MIGRATION_STRATEGY_OPTIONS = ['rehost', 'replatform', 'refactor', 'retire', 'retain'] as const;
export type MigrationStrategy = typeof MIGRATION_STRATEGY_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked', 'failed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export interface WaveResponse {
  id: string;
  name: string;
  wave_number: number;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  status: WaveStatus;
  application_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  name: string;
  wave_number: number;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
}
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  wave_id: string;
  wave_name: string;
  tier: Tier;
  migration_strategy: MigrationStrategy;
  owner: string | null;
  tech_stack: string | null;
  dependencies: string | null;
  status: ApplicationStatus;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  wave_id: string;
  tier: Tier;
  description?: string;
  migration_strategy?: MigrationStrategy;
  owner?: string;
  tech_stack?: string;
  dependencies?: string;
  status?: ApplicationStatus;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  wave_id?: string;
  tier?: Tier;
  migration_strategy?: MigrationStrategy;
  owner?: string;
  tech_stack?: string;
  dependencies?: string;
  status?: ApplicationStatus;
}
export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  application_id: string;
  application_name: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignee: string | null;
  due_date: string | null;
  notes: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  application_id: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  assignee?: string;
  due_date?: string;
  notes?: string;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  application_id?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  assignee?: string;
  due_date?: string;
  notes?: string;
}
export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: 'wave_number' | 'name' | 'start_date' | 'status';
  order?: 'asc' | 'desc';
}
export interface ApplicationListParams {
  search?: string;
  wave_id?: string;
  status?: ApplicationStatus;
  tier?: Tier;
  sort_by?: 'name' | 'status' | 'tier' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskListParams {
  search?: string;
  application_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  sort_by?: 'title' | 'status' | 'priority' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardSummary {
  total_applications: number;
  applications_by_status: {
    not_started: number;
    in_progress: number;
    migrated: number;
    validated: number;
    retired: number;
  };
  total_waves: number;
  waves_by_status: {
    planned: number;
    in_progress: number;
    completed: number;
    on_hold: number;
  };
  total_tasks: number;
  tasks_by_status: {
    pending: number;
    in_progress: number;
    completed: number;
    blocked: number;
    failed: number;
  };
  overdue_tasks: number;
  migration_progress_percent: number;
}