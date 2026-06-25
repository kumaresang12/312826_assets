export const JOB_TYPE_OPTIONS = ['ETL', 'AGGREGATION', 'ANALYTICS'] as const;
export type JobType = typeof JOB_TYPE_OPTIONS[number];
export const JOB_STATUS_OPTIONS = ['active', 'inactive', 'archived'] as const;
export type JobStatus = typeof JOB_STATUS_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export const TRIGGER_TYPE_OPTIONS = ['scheduled', 'manual'] as const;
export type TriggerType = typeof TRIGGER_TYPE_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['throughput', 'latency', 'memory', 'cpu'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export const PERIOD_OPTIONS = ['day', 'week', 'month'] as const;
export type Period = typeof PERIOD_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface JobCreate {
  name: string;
  description?: string;
  job_type: JobType;
  schedule_cron: string;
  timeout_minutes?: number;
  max_retries?: number;
  parallelism?: number;
  memory_limit_gb?: number;
  configuration?: Record<string, unknown>;
  status?: JobStatus;
}
export interface JobUpdate {
  name?: string;
  description?: string;
  schedule_cron?: string;
  timeout_minutes?: number;
  max_retries?: number;
  parallelism?: number;
  memory_limit_gb?: number;
  configuration?: Record<string, unknown>;
  status?: JobStatus;
}
export interface JobResponse {
  id: string;
  name: string;
  description: string | null;
  job_type: JobType;
  schedule_cron: string;
  timeout_minutes: number;
  max_retries: number;
  parallelism: number;
  memory_limit_gb: number;
  configuration: Record<string, unknown> | null;
  status: JobStatus;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface JobListResponse {
  items: JobResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface JobListParams {
  search?: string;
  job_type?: JobType;
  status?: JobStatus;
  sort_by?: 'name' | 'job_type' | 'created_at' | 'last_run_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ExecutionResponse {
  id: string;
  job_id: string;
  job_name: string;
  execution_number: string;
  status: ExecutionStatus;
  trigger_type: TriggerType;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  records_processed: number | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExecutionDetailResponse {
  id: string;
  job_id: string;
  job_name: string;
  execution_number: string;
  status: ExecutionStatus;
  trigger_type: TriggerType;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  records_processed: number | null;
  error_message: string | null;
  runtime_parameters: Record<string, unknown> | null;
  peak_memory_gb: number | null;
  avg_cpu_percent: number | null;
  throughput_records_per_sec: number | null;
  worker_count: number | null;
  logs: string[];
  created_at: string;
  updated_at: string;
}
export interface ExecutionListResponse {
  items: ExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ExecutionListParams {
  job_id?: string;
  status?: ExecutionStatus;
  start_date?: string;
  end_date?: string;
  sort_by?: 'started_at' | 'completed_at' | 'duration_seconds' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MetricResponse {
  id: string;
  execution_id: string;
  job_id: string;
  job_name: string;
  metric_type: MetricType;
  value: number;
  unit: string;
  baseline_value: number | null;
  variance_percent: number | null;
  recorded_at: string;
  created_at: string;
}
export interface MetricListResponse {
  items: MetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MetricListParams {
  job_id?: string;
  metric_type?: MetricType;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
export interface MetricsSummaryResponse {
  total_jobs: number;
  active_jobs: number;
  total_executions: number;
  successful_executions: number;
  failed_executions: number;
  success_rate_percent: number;
  avg_throughput_parity_percent: number;
  avg_latency_variance_percent: number;
  avg_memory_overhead_percent: number;
  period: Period;
}
export interface TriggerJobRequest {
  parameters?: Record<string, unknown>;
}