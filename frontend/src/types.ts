export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface Service {
  id: string;
  name: string;
  type: ServiceType;
  status: ServiceStatus;
  java_endpoints: number;
  migrated_endpoints: number;
  description: string | null;
  spring_version: string | null;
  django_version: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceCreate {
  name: string;
  type: ServiceType;
  java_endpoints: number;
  description?: string | null;
  spring_version?: string | null;
  django_version?: string | null;
}

export interface ServiceUpdate {
  name?: string;
  status?: ServiceStatus;
  migrated_endpoints?: number;
  description?: string | null;
  django_version?: string | null;
}

export interface Endpoint {
  id: string;
  service_id: string;
  method: HttpMethod;
  path: string;
  migration_status: MigrationStatus;
  java_implementation: string | null;
  django_implementation: string | null;
  auth_required: boolean;
  scope_required: string | null;
  created_at: string;
  updated_at: string;
}

export interface EndpointCreate {
  service_id: string;
  method: HttpMethod;
  path: string;
  java_implementation?: string | null;
  auth_required?: boolean;
  scope_required?: string | null;
}

export interface EndpointUpdate {
  migration_status?: MigrationStatus;
  django_implementation?: string | null;
  auth_required?: boolean;
  scope_required?: string | null;
}

export interface TestResult {
  id: string;
  service_id: string;
  endpoint_id: string | null;
  test_type: TestType;
  status: TestStatus;
  test_name: string | null;
  error_message: string | null;
  execution_time_ms: number | null;
  baseline_time_ms: number | null;
  created_at: string;
  updated_at: string;
}

export interface TestResultCreate {
  service_id: string;
  endpoint_id?: string | null;
  test_type: TestType;
  test_name?: string | null;
}

export interface TestResultUpdate {
  status?: TestStatus;
  error_message?: string | null;
  execution_time_ms?: number | null;
  baseline_time_ms?: number | null;
}

export interface ServiceListParams {
  status?: ServiceStatus;
  type?: ServiceType;
  page?: number;
  page_size?: number;
}

export interface ServiceListResponse {
  results: Service[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface EndpointListParams {
  service_id?: string;
  method?: HttpMethod;
  migration_status?: MigrationStatus;
  page?: number;
  page_size?: number;
}

export interface EndpointListResponse {
  results: Endpoint[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface TestResultListParams {
  service_id?: string;
  endpoint_id?: string;
  test_type?: TestType[];
  status?: TestStatus;
  page?: number;
  page_size?: number;
}

export interface TestResultListResponse {
  results: TestResult[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface HealthResponse {
  status: string;
}

export const SERVICE_TYPE_OPTIONS = ['auth', 'order', 'inventory', 'notification', 'reporting'] as const;
export type ServiceType = typeof SERVICE_TYPE_OPTIONS[number];

export const SERVICE_STATUS_OPTIONS = ['pending', 'migrating', 'completed', 'failed'] as const;
export type ServiceStatus = typeof SERVICE_STATUS_OPTIONS[number];

export const HTTP_METHOD_OPTIONS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const;
export type HttpMethod = typeof HTTP_METHOD_OPTIONS[number];

export const MIGRATION_STATUS_OPTIONS = ['pending', 'migrated', 'tested', 'failed'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];

export const TEST_TYPE_OPTIONS = ['authentication', 'authorization', 'contract', 'regression', 'performance', 'integration'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];

export const TEST_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];