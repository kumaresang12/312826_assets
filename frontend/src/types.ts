export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export const DOCUMENT_TYPE_OPTIONS = ['invoice', 'receipt', 'contract', 'form', 'report', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const DOCUMENT_SOURCE_OPTIONS = ['upload', 'email', 'api', 'scan'] as const;
export type DocumentSource = typeof DOCUMENT_SOURCE_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['pending', 'processing', 'extracted', 'validated', 'failed'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const EXTRACTION_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'reviewed'] as const;
export type ExtractionStatus = typeof EXTRACTION_STATUS_OPTIONS[number];
export const VALIDATION_RULE_TYPE_OPTIONS = ['format', 'range', 'required', 'cross_field', 'lookup', 'custom'] as const;
export type ValidationRuleType = typeof VALIDATION_RULE_TYPE_OPTIONS[number];
export const VALIDATION_SEVERITY_OPTIONS = ['error', 'warning'] as const;
export type ValidationSeverity = typeof VALIDATION_SEVERITY_OPTIONS[number];
export const PIPELINE_EXECUTION_STATUS_OPTIONS = ['queued', 'running', 'completed', 'failed', 'cancelled'] as const;
export type PipelineExecutionStatus = typeof PIPELINE_EXECUTION_STATUS_OPTIONS[number];
export const STEP_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'skipped'] as const;
export type StepStatus = typeof STEP_STATUS_OPTIONS[number];
export const ON_FAILURE_OPTIONS = ['stop', 'continue', 'skip'] as const;
export type OnFailure = typeof ON_FAILURE_OPTIONS[number];
export const AGENT_TYPE_OPTIONS = ['extractor', 'validator', 'transformer', 'router', 'notifier'] as const;
export type AgentType = typeof AGENT_TYPE_OPTIONS[number];
export const INTEGRATION_TYPE_OPTIONS = ['database', 'api', 'file_storage', 'email', 'webhook', 'erp', 'crm'] as const;
export type IntegrationType = typeof INTEGRATION_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['success', 'failure'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export const WORKFLOW_STATUS_OPTIONS = ['draft', 'active', 'paused', 'archived'] as const;
export type WorkflowStatus = typeof WORKFLOW_STATUS_OPTIONS[number];
export const TRIGGER_TYPE_OPTIONS = ['manual', 'scheduled', 'document_upload', 'api_call', 'webhook'] as const;
export type TriggerType = typeof TRIGGER_TYPE_OPTIONS[number];
export const ACTION_TYPE_OPTIONS = ['process_document', 'validate', 'transform', 'send_to_integration', 'notify', 'conditional', 'wait'] as const;
export type ActionType = typeof ACTION_TYPE_OPTIONS[number];
export const WORKFLOW_ON_FAILURE_OPTIONS = ['stop', 'continue', 'retry'] as const;
export type WorkflowOnFailure = typeof WORKFLOW_ON_FAILURE_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['document_uploaded', 'extraction_completed', 'validation_completed', 'workflow_executed', 'pipeline_completed', 'error_occurred'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export const DASHBOARD_PERIOD_OPTIONS = ['today', 'week', 'month', 'year'] as const;
export type DashboardPeriod = typeof DASHBOARD_PERIOD_OPTIONS[number];
export const TEMPLATE_TYPE_OPTIONS = ['pipeline', 'agent', 'integration', 'workflow', 'validation'] as const;
export type TemplateType = typeof TEMPLATE_TYPE_OPTIONS[number];
export interface DocumentResponse {
  id: string;
  filename: string;
  document_type: DocumentType;
  source: DocumentSource;
  status: DocumentStatus;
  file_size_bytes: number;
  mime_type: string;
  metadata: Record<string, unknown> | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreateRequest {
  filename: string;
  content_base64: string;
  document_type: DocumentType;
  source?: DocumentSource;
  metadata?: Record<string, unknown> | null;
}
export interface DocumentUpdateRequest {
  filename?: string;
  document_type?: DocumentType;
  metadata?: Record<string, unknown> | null;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  meta: PaginationMeta;
}
export interface DocumentListParams {
  search?: string;
  status?: DocumentStatus;
  document_type?: DocumentType;
  source?: DocumentSource;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ProcessDocumentRequest {
  pipeline_id?: string | null;
  priority?: 'low' | 'normal' | 'high';
}
export interface ExtractionResponse {
  id: string;
  document_id: string;
  pipeline_execution_id: string | null;
  status: ExtractionStatus;
  extracted_data: Record<string, unknown>;
  confidence_score: number;
  field_confidences: Record<string, number>;
  raw_text: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExtractionUpdateRequest {
  extracted_data?: Record<string, unknown>;
  status?: ExtractionStatus;
}
export interface ExtractionListResponse {
  items: ExtractionResponse[];
  meta: PaginationMeta;
}
export interface ExtractionListParams {
  document_id?: string;
  status?: ExtractionStatus;
  confidence_min?: number;
  confidence_max?: number;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ValidateExtractionRequest {
  rule_ids?: string[] | null;
}
export interface ValidationError {
  rule_id: string;
  rule_name: string;
  field_name: string;
  message: string;
  severity: ValidationSeverity;
}
export interface ValidationResultResponse {
  id: string;
  extraction_id: string;
  is_valid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
  rules_executed: number;
  created_at: string;
}
export interface ValidationRuleResponse {
  id: string;
  name: string;
  description: string | null;
  rule_type: ValidationRuleType;
  field_name: string;
  rule_config: Record<string, unknown>;
  error_message: string;
  severity: ValidationSeverity;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ValidationRuleCreateRequest {
  name: string;
  description?: string | null;
  rule_type: ValidationRuleType;
  field_name: string;
  rule_config: Record<string, unknown>;
  error_message: string;
  severity?: ValidationSeverity;
  priority?: number;
  is_active?: boolean;
}
export interface ValidationRuleUpdateRequest {
  name?: string;
  description?: string | null;
  rule_type?: ValidationRuleType;
  field_name?: string;
  rule_config?: Record<string, unknown>;
  error_message?: string;
  severity?: ValidationSeverity;
  priority?: number;
  is_active?: boolean;
}
export interface ValidationRuleListResponse {
  items: ValidationRuleResponse[];
  meta: PaginationMeta;
}
export interface ValidationRuleListParams {
  search?: string;
  rule_type?: ValidationRuleType;
  field_name?: string;
  is_active?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface PipelineStep {
  step_order: number;
  agent_id: string;
  step_config?: Record<string, unknown> | null;
  on_failure?: OnFailure;
}
export interface PipelineResponse {
  id: string;
  name: string;
  description: string | null;
  document_type: DocumentType;
  steps: PipelineStep[];
  is_active: boolean;
  config: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}
export interface PipelineCreateRequest {
  name: string;
  description?: string | null;
  document_type: DocumentType;
  steps: PipelineStep[];
  is_active?: boolean;
  config?: Record<string, unknown> | null;
}
export interface PipelineUpdateRequest {
  name?: string;
  description?: string | null;
  document_type?: DocumentType;
  steps?: PipelineStep[];
  is_active?: boolean;
  config?: Record<string, unknown> | null;
}
export interface PipelineListResponse {
  items: PipelineResponse[];
  meta: PaginationMeta;
}
export interface PipelineListParams {
  search?: string;
  is_active?: boolean;
  document_type?: DocumentType;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface StepResult {
  step_order: number;
  agent_id: string;
  status: StepStatus;
  started_at: string | null;
  completed_at: string | null;
  output: Record<string, unknown> | null;
  error_message: string | null;
}
export interface PipelineExecutionResponse {
  id: string;
  pipeline_id: string;
  document_id: string;
  status: PipelineExecutionStatus;
  current_step: number | null;
  total_steps: number;
  step_results: StepResult[];
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  duration_ms: number | null;
  created_at: string;
}
export interface PipelineExecutionListResponse {
  items: PipelineExecutionResponse[];
  meta: PaginationMeta;
}
export interface PipelineExecutionListParams {
  pipeline_id?: string;
  document_id?: string;
  status?: PipelineExecutionStatus;
  started_after?: string;
  started_before?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  agent_type: AgentType;
  config: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface AgentCreateRequest {
  name: string;
  description?: string | null;
  agent_type: AgentType;
  config: Record<string, unknown>;
  is_active?: boolean;
}
export interface AgentUpdateRequest {
  name?: string;
  description?: string | null;
  agent_type?: AgentType;
  config?: Record<string, unknown>;
  is_active?: boolean;
}
export interface AgentListResponse {
  items: AgentResponse[];
  meta: PaginationMeta;
}
export interface AgentListParams {
  search?: string;
  agent_type?: AgentType;
  is_active?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface AgentTestRequest {
  test_input: Record<string, unknown>;
}
export interface AgentTestResponse {
  success: boolean;
  output: Record<string, unknown> | null;
  error_message: string | null;
  execution_time_ms: number;
}
export interface IntegrationResponse {
  id: string;
  name: string;
  description: string | null;
  integration_type: IntegrationType;
  config: Record<string, unknown>;
  is_active: boolean;
  last_tested_at: string | null;
  last_test_status: TestStatus | null;
  created_at: string;
  updated_at: string;
}
export interface IntegrationCreateRequest {
  name: string;
  description?: string | null;
  integration_type: IntegrationType;
  config: Record<string, unknown>;
  credentials?: Record<string, unknown> | null;
  is_active?: boolean;
}
export interface IntegrationUpdateRequest {
  name?: string;
  description?: string | null;
  integration_type?: IntegrationType;
  config?: Record<string, unknown>;
  credentials?: Record<string, unknown> | null;
  is_active?: boolean;
}
export interface IntegrationListResponse {
  items: IntegrationResponse[];
  meta: PaginationMeta;
}
export interface IntegrationListParams {
  search?: string;
  integration_type?: IntegrationType;
  is_active?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface IntegrationTestResponse {
  success: boolean;
  message: string;
  response_time_ms: number;
  details: Record<string, unknown> | null;
}
export interface WorkflowStep {
  step_order: number;
  action_type: ActionType;
  action_config?: Record<string, unknown> | null;
  on_failure?: WorkflowOnFailure;
  retry_count?: number;
}
export interface WorkflowResponse {
  id: string;
  name: string;
  description: string | null;
  trigger_type: TriggerType;
  trigger_config: Record<string, unknown> | null;
  steps: WorkflowStep[];
  status: WorkflowStatus;
  last_run_at: string | null;
  run_count: number;
  created_at: string;
  updated_at: string;
}
export interface WorkflowCreateRequest {
  name: string;
  description?: string | null;
  trigger_type: TriggerType;
  trigger_config?: Record<string, unknown> | null;
  steps: WorkflowStep[];
  status?: WorkflowStatus;
}
export interface WorkflowUpdateRequest {
  name?: string;
  description?: string | null;
  trigger_type?: TriggerType;
  trigger_config?: Record<string, unknown> | null;
  steps?: WorkflowStep[];
  status?: WorkflowStatus;
}
export interface WorkflowListResponse {
  items: WorkflowResponse[];
  meta: PaginationMeta;
}
export interface WorkflowListParams {
  search?: string;
  status?: WorkflowStatus;
  trigger_type?: TriggerType;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface WorkflowExecuteRequest {
  input_data?: Record<string, unknown> | null;
  document_id?: string | null;
}
export interface WorkflowStepResult {
  step_order: number;
  action_type: string;
  status: StepStatus;
  started_at: string | null;
  completed_at: string | null;
  output: Record<string, unknown> | null;
  error_message: string | null;
}
export interface WorkflowExecutionResponse {
  id: string;
  workflow_id: string;
  status: PipelineExecutionStatus;
  current_step: number | null;
  total_steps: number;
  step_results: WorkflowStepResult[];
  input_data: Record<string, unknown> | null;
  output_data: Record<string, unknown> | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}
export interface WorkflowExecutionListResponse {
  items: WorkflowExecutionResponse[];
  meta: PaginationMeta;
}
export interface WorkflowExecutionListParams {
  workflow_id?: string;
  status?: PipelineExecutionStatus;
  started_after?: string;
  started_before?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TrendDataPoint {
  date: string;
  count: number;
}
export interface DashboardStatsResponse {
  period: DashboardPeriod;
  documents_processed: number;
  documents_pending: number;
  documents_failed: number;
  extractions_completed: number;
  validations_passed: number;
  validations_failed: number;
  workflows_executed: number;
  average_processing_time_ms: number;
  average_confidence_score: number;
  processing_trend: TrendDataPoint[];
}
export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  entity_type: string;
  entity_id: string;
  entity_name: string;
  status: string;
  message: string;
  timestamp: string;
}
export interface DashboardActivityResponse {
  items: ActivityItem[];
}
export interface ConfigurationTemplateResponse {
  id: string;
  name: string;
  description: string | null;
  template_type: TemplateType;
  template_data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}
export interface ConfigurationTemplateCreateRequest {
  name: string;
  description?: string | null;
  template_type: TemplateType;
  template_data: Record<string, unknown>;
}
export interface ConfigurationTemplateUpdateRequest {
  name?: string;
  description?: string | null;
  template_type?: TemplateType;
  template_data?: Record<string, unknown>;
}
export interface ConfigurationTemplateListResponse {
  items: ConfigurationTemplateResponse[];
  meta: PaginationMeta;
}
export interface ConfigurationTemplateListParams {
  search?: string;
  template_type?: TemplateType;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}