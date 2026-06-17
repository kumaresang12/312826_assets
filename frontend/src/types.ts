export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'migrated', 'failed', 'on_hold'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const CRITICALITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Criticality = typeof CRITICALITY_OPTIONS[number];

export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'cancelled'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked', 'failed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  owner: string | null;
  criticality: Criticality;
  status: ApplicationStatus;
  wave_id: string | null;
  wave_name: string | null;
  source_environment: string | null;
  target_environment: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationCreate {
  name: string;
  description?: string;
  owner?: string;
  criticality: Criticality;
  wave_id?: string | null;
  source_environment?: string;
  target_environment?: string;
}

export interface ApplicationUpdate {
  name?: string;
  description?: string;
  owner?: string;
  criticality?: Criticality;
  status?: ApplicationStatus;
  wave_id?: string | null;
  source_environment?: string;
  target_environment?: string;
}

export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  wave_id?: string;
  criticality?: Criticality;
  sort_by?: 'name' | 'status' | 'criticality' | 'created_at';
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
  sequence_order: number;
  start_date: string;
  end_date: string | null;
  status: WaveStatus;
  application_count: number;
  created_at: string;
  updated_at: string;
}

export interface WaveCreate {
  name: string;
  description?: string;
  sequence_order: number;
  start_date: string;
  end_date?: string | null;
}

export interface WaveUpdate {
  name?: string;
  description?: string;
  sequence_order?: number;
  start_date?: string;
  end_date?: string | null;
  status?: WaveStatus;
}

export interface WaveListParams {
  search?: string;
  status?: WaveStatus;
  sort_by?: 'name' | 'start_date' | 'status' | 'sequence_order';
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

export interface MigrationTaskResponse {
  id: string;
  title: string;
  description: string | null;
  application_id: string;
  application_name: string;
  assigned_to: string | null;
  status: TaskStatus;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface MigrationTaskCreate {
  title: string;
  description?: string;
  application_id: string;
  assigned_to?: string;
  due_date?: string | null;
}

export interface MigrationTaskUpdate {
  title?: string;
  description?: string;
  assigned_to?: string;
  status?: TaskStatus;
  due_date?: string | null;
}

export interface MigrationTaskListParams {
  search?: string;
  application_id?: string;
  status?: TaskStatus;
  assigned_to?: string;
  sort_by?: 'title' | 'status' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface MigrationTaskListResponse {
  items: MigrationTaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardSummary {
  total_applications: number;
  applications_migrated: number;
  applications_in_progress: number;
  applications_not_started: number;
  applications_failed: number;
  total_waves: number;
  active_waves: number;
  total_tasks: number;
  tasks_completed: number;
  tasks_overdue: number;
}