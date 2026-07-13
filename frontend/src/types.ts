export interface LinkedListRequest {
  name: string;
  node_type: 'Integer' | 'String';
  values: string[];
  description?: string;
}

export interface LinkedListResponse {
  id: string;
  name: string;
  node_type: 'Integer' | 'String';
  values: string[];
  node_count: number;
  status: 'active' | 'archived';
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface TestCaseRequest {
  name: string;
  category: 'empty' | 'single' | 'multiple';
  input_values: string[];
  expected_output: string[];
  description?: string;
}

export interface TestCaseResponse {
  id: string;
  name: string;
  category: 'empty' | 'single' | 'multiple';
  input_values: string[];
  expected_output: string[];
  status: 'pass' | 'fail' | 'pending';
  last_run_at: string | null;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface ReversalResultResponse {
  original_values: string[];
  reversed_values: string[];
  steps: string[];
  execution_time_ms: number;
  memory_usage?: string;
}

export interface TestExecutionResponse {
  test_case_id: string;
  status: 'pass' | 'fail';
  actual_output: string[];
  expected_output: string[];
  execution_time_ms: number;
  error_message: string | null;
  executed_at: string;
}

export interface OperationResponse {
  id: string;
  operation_type: 'reverse' | 'create' | 'update' | 'test';
  status: 'completed' | 'failed';
  entity_id: string | null;
  entity_type: 'LinkedList' | 'TestCase' | null;
  execution_time_ms: number;
  details: Record<string, unknown>;
  error_message: string | null;
  created_at: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface HealthResponse {
  status: string;
}

export interface LinkedListListParams {
  node_type?: 'Integer' | 'String';
  status?: 'active' | 'archived';
}

export interface TestCaseListParams {
  status?: 'pass' | 'fail' | 'pending';
  category?: 'empty' | 'single' | 'multiple';
}

export interface OperationListParams {
  operation_type?: 'reverse' | 'create' | 'update' | 'test';
  status?: 'completed' | 'failed';
}

export const NODE_TYPE_OPTIONS = ['Integer', 'String'] as const;
export type NodeType = typeof NODE_TYPE_OPTIONS[number];

export const LIST_STATUS_OPTIONS = ['active', 'archived'] as const;
export type ListStatus = typeof LIST_STATUS_OPTIONS[number];

export const TEST_CATEGORY_OPTIONS = ['empty', 'single', 'multiple'] as const;
export type TestCategory = typeof TEST_CATEGORY_OPTIONS[number];

export const TEST_STATUS_OPTIONS = ['pass', 'fail', 'pending'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];

export const OPERATION_TYPE_OPTIONS = ['reverse', 'create', 'update', 'test'] as const;
export type OperationType = typeof OPERATION_TYPE_OPTIONS[number];

export const OPERATION_STATUS_OPTIONS = ['completed', 'failed'] as const;
export type OperationStatus = typeof OPERATION_STATUS_OPTIONS[number];