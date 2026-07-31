export const SCENARIO_TYPE_OPTIONS = ['jmeter', 'postman', 'har'] as const;
export type ScenarioType = typeof SCENARIO_TYPE_OPTIONS[number];

export const SCENARIO_STATUS_OPTIONS = ['draft', 'validated', 'invalid'] as const;
export type ScenarioStatus = typeof SCENARIO_STATUS_OPTIONS[number];

export const EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];

export const LOAD_PROFILE_OPTIONS = ['constant', 'step', 'spike'] as const;
export type LoadProfile = typeof LOAD_PROFILE_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ScenarioResponse {
  id: string;
  name: string;
  description: string | null;
  type: ScenarioType;
  status: ScenarioStatus;
  file_name: string;
  file_size: number;
  s3_key: string;
  endpoint_count: number | null;
  execution_count: number;
  created_at: string;
  updated_at: string;
}

export interface ExecutionResponse {
  id: string;
  scenario_id: string;
  scenario_name: string;
  name: string | null;
  status: ExecutionStatus;
  virtual_users: number;
  load_profile: LoadProfile;
  ramp_up_minutes: number;
  duration_minutes: number;
  agent_count: number;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface MetricsResponse {
  execution_id: string;
  timestamp: string;
  current_virtual_users: number;
  target_virtual_users: number;
  requests_per_second: number;
  total_requests: number;
  response_time_p50_ms: number;
  response_time_p95_ms: number;
  response_time_p99_ms: number;
  error_rate_percent: number;
  status_2xx_count: number;
  status_3xx_count: number;
  status_4xx_count: number;
  status_5xx_count: number;
  time_series: Array<{
    timestamp: string;
    p50_ms: number;
    p95_ms: number;
    p99_ms: number;
    rps: number;
  }>;
}

export interface EndpointMetric {
  endpoint: string;
  method: string;
  request_count: number;
  response_time_p95_ms: number;
  response_time_p99_ms: number;
  error_rate_percent: number;
}

export interface ValidationResult {
  valid: boolean;
  endpoint_count: number;
  endpoints: Array<{
    method: string;
    url: string;
    name: string;
  }>;
  errors: string[];
}

export interface DashboardSummary {
  total_scenarios: number;
  total_executions: number;
  active_executions: number;
  executions_today: number;
  avg_response_time_ms: number;
  total_requests_today: number;
  recent_executions: ExecutionResponse[];
}

export interface ScenarioListParams {
  search?: string;
  type?: ScenarioType;
  status?: ScenarioStatus;
  sort_by?: 'name' | 'created_at' | 'file_size';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ScenarioListResponse {
  items: ScenarioResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ExecutionListParams {
  scenario_id?: string;
  status?: ExecutionStatus;
  sort_by?: 'started_at' | 'virtual_users' | 'duration_minutes';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ExecutionListResponse {
  items: ExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface UpdateScenarioInput {
  name?: string;
  description?: string;
}

export interface CreateExecutionInput {
  scenario_id: string;
  name?: string;
  virtual_users: number;
  load_profile: LoadProfile;
  ramp_up_minutes?: number;
  duration_minutes: number;
}