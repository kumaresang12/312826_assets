export const WAVE_OPTIONS = ['WAVE_0', 'WAVE_1', 'WAVE_2A', 'WAVE_2B', 'WAVE_3'] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const WAVE_LABELS: Record<Wave, string> = {
  WAVE_0: 'Wave 0 - Foundation',
  WAVE_1: 'Wave 1 - Shared Services',
  WAVE_2A: 'Wave 2A - E-Commerce',
  WAVE_2B: 'Wave 2B - Data Platform',
  WAVE_3: 'Wave 3 - Modern Apps'
};
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  wave: Wave;
  status: ApplicationStatus;
  source_environment: string;
  target_aws_services: string;
  target_completion_date: string | null;
  owner: string | null;
  estimated_downtime_hours: number | null;
  notes: string | null;
  task_count: number;
  completed_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  wave: Wave;
  status?: ApplicationStatus;
  source_environment: string;
  target_aws_services: string;
  target_completion_date?: string;
  owner?: string;
  estimated_downtime_hours?: number;
  notes?: string;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  wave?: Wave;
  status?: ApplicationStatus;
  source_environment?: string;
  target_aws_services?: string;
  target_completion_date?: string;
  owner?: string;
  estimated_downtime_hours?: number;
  notes?: string;
}
export interface ApplicationListParams {
  search?: string;
  wave?: Wave;
  status?: ApplicationStatus;
  sort_by?: 'name' | 'wave' | 'status' | 'target_completion_date' | 'created_at';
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
export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  application_id: string;
  application_name: string;
  status: TaskStatus;
  priority: Priority;
  assignee: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string;
  application_id: string;
  status?: TaskStatus;
  priority?: Priority;
  assignee?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  application_id?: string;
  status?: TaskStatus;
  priority?: Priority;
  assignee?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
}
export interface TaskListParams {
  search?: string;
  application_id?: string;
  status?: TaskStatus;
  priority?: Priority;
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
  total_pages: number;
}
export interface DashboardSummary {
  total_applications: number;
  completed_applications: number;
  in_progress_applications: number;
  blocked_applications: number;
  total_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  overall_progress_percentage: number;
}
export interface WaveProgress {
  wave: Wave;
  wave_label: string;
  total_applications: number;
  completed_applications: number;
  progress_percentage: number;
}