export const SERVICE_STATUS_OPTIONS = ['pending', 'in_progress', 'converted', 'testing', 'approved', 'deployed'] as const;
export type ServiceStatus = typeof SERVICE_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['load', 'stress', 'latency', 'throughput'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const BENCHMARK_RESULT_OPTIONS = ['pass', 'fail', 'pending'] as const;
export type BenchmarkResult = typeof BENCHMARK_RESULT_OPTIONS[number];
export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];
export interface ServiceResponse {
  id: string;
  name: string;
  description?: string;
  java_repository_url: string;
  python_repository_url?: string;
  team: string;
  status: ServiceStatus;
  priority: Priority;
  java_lines_of_code?: number;
  python_lines_of_code?: number;
  conversion_progress?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface ServiceCreate {
  name: string;
  description?: string;
  java_repository_url: string;
  python_repository_url?: string;
  team: string;
  priority?: Priority;
  java_lines_of_code?: number;
  notes?: string;
}
export interface ServiceUpdate {
  name?: string;
  description?: string;
  java_repository_url?: string;
  python_repository_url?: string;
  team?: string;
  status?: ServiceStatus;
  priority?: Priority;
  java_lines_of_code?: number;
  python_lines_of_code?: number;
  conversion_progress?: number;
  notes?: string;
}
export interface ServiceListParams {
  search?: string;
  status?: ServiceStatus;
  team?: string;
  sort_by?: 'name' | 'status' | 'created_at' | 'priority';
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
export interface BenchmarkResponse {
  id: string;
  service_id: string;
  service_name?: string;
  test_type: TestType;
  java_latency_ms: number;
  python_latency_ms?: number;
  java_throughput_rps: number;
  python_throughput_rps?: number;
  java_memory_mb?: number;
  python_memory_mb?: number;
  result: BenchmarkResult;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface BenchmarkCreate {
  service_id: string;
  test_type: TestType;
  java_latency_ms: number;
  python_latency_ms?: number;
  java_throughput_rps: number;
  python_throughput_rps?: number;
  java_memory_mb?: number;
  python_memory_mb?: number;
  result?: BenchmarkResult;
  notes?: string;
}
export interface BenchmarkUpdate {
  test_type?: TestType;
  java_latency_ms?: number;
  python_latency_ms?: number;
  java_throughput_rps?: number;
  python_throughput_rps?: number;
  java_memory_mb?: number;
  python_memory_mb?: number;
  result?: BenchmarkResult;
  notes?: string;
}
export interface BenchmarkListParams {
  service_id?: string;
  result?: BenchmarkResult;
  test_type?: TestType;
  sort_by?: 'created_at' | 'test_type' | 'result';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BenchmarkListResponse {
  items: BenchmarkResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CutoverResponse {
  id: string;
  service_id: string;
  service_name?: string;
  scheduled_date: string;
  requested_by: string;
  approval_status: ApprovalStatus;
  approved_by?: string;
  justification?: string;
  rollback_plan?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
}
export interface CutoverCreate {
  service_id: string;
  scheduled_date: string;
  requested_by: string;
  justification?: string;
  rollback_plan?: string;
}
export interface CutoverUpdate {
  scheduled_date?: string;
  approval_status?: ApprovalStatus;
  approved_by?: string;
  justification?: string;
  rollback_plan?: string;
  rejection_reason?: string;
}
export interface CutoverListParams {
  service_id?: string;
  approval_status?: ApprovalStatus;
  sort_by?: 'created_at' | 'scheduled_date' | 'approval_status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CutoverListResponse {
  items: CutoverResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_services: number;
  services_by_status: {
    pending: number;
    in_progress: number;
    converted: number;
    testing: number;
    approved: number;
    deployed: number;
  };
  total_benchmarks: number;
  benchmarks_passed: number;
  benchmarks_failed: number;
  pending_cutovers: number;
  approved_cutovers: number;
  recent_services: ServiceResponse[];
}