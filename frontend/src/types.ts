export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'on_hold'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'in_review', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export interface ApplicationResponse {
  id: string;
  name: string;
  description: string;
  status: ApplicationStatus;
  progress_percent: number;
  target_completion_date: string | null;
  tech_lead: string | null;
  total_waves: number;
  completed_waves: number;
  created_at: string;
  updated_at: string;
}

export interface ApplicationCreate {
  name: string;
  description: string;
  status?: ApplicationStatus;
  target_completion_date?: string | null;
  tech_lead?: string | null;
}

export interface ApplicationUpdate {
  name?: string;
  description?: string;
  status?: ApplicationStatus;
  target_completion_date?: string | null;
  tech_lead?: string | null;
}

export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  sort_by?: 'name' | 'status' | 'progress_percent' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface WaveResponse {
  id: string;
  application_id: string;
  application_name: string;
  name: string;
  wave_number: number;
  description: string | null;
  status: WaveStatus;
  start_date: string | null;
  end_date: string | null;
  rollout_percentage: number;
  total_tasks: number;
  completed_tasks: number;
  created_at: string;
  updated_at: string;
}

export interface WaveCreate {
  application_id: string;
  name: string;
  wave_number: number;
  description?: string | null;
  status?: WaveStatus;
  start_date?: string | null;
  end_date?: string | null;
  rollout_percentage?: number;
}

export interface WaveUpdate {
  name?: string;
  wave_number?: number;
  description?: string | null;
  status?: WaveStatus;
  start_date?: string | null;
  end_date?: string | null;
  rollout_percentage?: number;
}

export interface WaveListParams {
  application_id?: string;
  status?: WaveStatus;
  sort_by?: 'wave_number' | 'start_date' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TaskResponse {
  id: string;
  wave_id: string;
  wave_name: string;
  application_name: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  wave_id: string;
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}

export interface TaskListParams {
  search?: string;
  wave_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  sort_by?: 'title' | 'status' | 'priority' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardSummary {
  total_applications: number;
  applications_in_progress: number;
  applications_completed: number;
  total_waves: number;
  waves_in_progress: number;
  waves_completed: number;
  total_tasks: number;
  tasks_completed: number;
  tasks_blocked: number;
  tasks_overdue: number;
  overall_progress_percent: number;
}