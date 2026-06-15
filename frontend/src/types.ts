export const DOCUMENT_STATUS_OPTIONS = ['pending', 'processing', 'extracted', 'validated', 'failed'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['invoice', 'receipt', 'contract', 'form', 'report', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const EXTRACTION_JOB_STATUS_OPTIONS = ['queued', 'running', 'completed', 'failed'] as const;
export type ExtractionJobStatus = typeof EXTRACTION_JOB_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'normal', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['pending', 'valid', 'invalid', 'needs_review'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export const FIELD_TYPE_OPTIONS = ['text', 'number', 'date', 'currency', 'boolean', 'array', 'object'] as const;
export type FieldType = typeof FIELD_TYPE_OPTIONS[number];
export const RULE_TYPE_OPTIONS = ['regex', 'range', 'lookup', 'custom', 'required', 'format'] as const;
export type RuleType = typeof RULE_TYPE_OPTIONS[number];
export const WORKFLOW_STATUS_OPTIONS = ['draft', 'active', 'paused', 'archived'] as const;
export type WorkflowStatus = typeof WORKFLOW_STATUS_OPTIONS[number];
export const TRIGGER_TYPE_OPTIONS = ['manual', 'scheduled', 'on_extraction', 'on_validation'] as const;
export type TriggerType = typeof TRIGGER_TYPE_OPTIONS[number];
export const STEP_TYPE_OPTIONS = ['extract', 'validate', 'transform', 'load', 'notify', 'condition'] as const;
export type StepType = typeof STEP_TYPE_OPTIONS[number];
export const ON_FAILURE_OPTIONS = ['stop', 'continue', 'retry'] as const;
export type OnFailure = typeof ON_FAILURE_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export const AGENT_TYPE_OPTIONS = ['extractor', 'validator', 'transformer', 'loader'] as const;
export type AgentType = typeof AGENT_TYPE_OPTIONS[number];
export const AGENT_STATUS_OPTIONS = ['active', 'inactive', 'error'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];
export const CONFIG_TYPE_OPTIONS = ['extraction', 'validation', 'workflow', 'integration'] as const;
export type ConfigType = typeof CONFIG_TYPE_OPTIONS[number];
export const INTEGRATION_TYPE_OPTIONS = ['database', 'api', 'file_storage', 'message_queue', 'webhook'] as const;
export type IntegrationType = typeof INTEGRATION_TYPE_OPTIONS[number];
export const INTEGRATION_STATUS_OPTIONS = ['connected', 'disconnected', 'error'] as const;
export type IntegrationStatus = typeof INTEGRATION_STATUS_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['document_uploaded', 'extraction_started', 'extraction_completed', 'validation_completed', 'workflow_executed', 'agent_registered', 'integration_connected'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export interface DocumentResponse {
  id: string;
  filename: string;
  document_type: DocumentType;
  mime_type: string;
  file_size_bytes: number;
  status: DocumentStatus;
  metadata: Record<string, unknown> | null;
  storage_path: string;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreateRequest {
  filename: string;
  content_base64: string;
  document_type: DocumentType;
  mime_type?: string;
  metadata?: Record<string, unknown> | null;
}
export interface DocumentUpdateRequest {
  filename?: string;
  document_type?: DocumentType;
  metadata?: Record<string, unknown> | null;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentListParams {
  search?: string;
  status?: DocumentStatus;
  document_type?: DocumentType;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ExtractionOptionsRequest {
  agent_id?: string | null;
  configuration_id?: string | null;
  priority?: Priority;
  options?: Record<string, unknown> | null;
}
export interface ExtractionJobResponse {
  id: string;
  document_id: string;
  agent_id: string | null;
  configuration_id: string | null;
  status: ExtractionJobStatus;
  priority: Priority;
  progress_percent: number;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExtractionJobListResponse {
  items: ExtractionJobResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ExtractionJobListParams {
  document_id?: string;
  status?: ExtractionJobStatus;
  agent_id?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ExtractedDataResponse {
  id: string;
  document_id: string;
  job_id: string;
  field_name: string;
  field_value: string;
  field_type: FieldType;
  confidence_score: number;
  bounding_box: Record<string, unknown> | null;
  validation_status: ValidationStatus;
  is_manually_corrected: boolean;
  original_value: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExtractedDataUpdateRequest {
  field_value?: string;
  validation_status?: ValidationStatus;
}
export interface ExtractedDataListResponse {
  items: ExtractedDataResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ExtractedDataListParams {
  document_id?: string;
  job_id?: string;
  validation_status?: ValidationStatus;
  field_name?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ValidationRuleResponse {
  id: string;
  name: string;
  description: string | null;
  rule_type: RuleType;
  field_name: string;
  rule_definition: Record<string, unknown>;
  error_message: string;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ValidationRuleCreateRequest {
  name: string;
  description?: string | null;
  rule_type: RuleType;
  field_name: string;
  rule_definition: Record<string, unknown>;
  error_message: string;
  priority?: number;
  is_active?: boolean;
}
export interface ValidationRuleUpdateRequest {
  name?: string;
  description?: string | null;
  rule_type?: RuleType;
  field_name?: string;
  rule_definition?: Record<string, unknown>;
  error_message?: string;
  priority?: number;
  is_active?: boolean;
}
export interface ValidationRuleListResponse {
  items: ValidationRuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ValidationRuleListParams {
  search?: string;
  rule_type?: RuleType;
  field_name?: string;
  is_active?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ValidationResultResponse {
  id: string;
  extracted_data_id: string;
  rule_id: string;
  is_valid: boolean;
  error_message: string | null;
  validated_value: string;
  created_at: string;
}
export interface ValidationResultListResponse {
  items: ValidationResultResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ValidationResultListParams {
  extracted_data_id?: string;
  rule_id?: string;
  is_valid?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WorkflowStep {
  step_order: number;
  step_type: StepType;
  action: string;
  config?: Record<string, unknown> | null;
  on_failure?: OnFailure;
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
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WorkflowListParams {
  search?: string;
  status?: WorkflowStatus;
  trigger_type?: TriggerType;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WorkflowExecuteRequest {
  document_ids?: string[] | null;
  parameters?: Record<string, unknown> | null;
}
export interface WorkflowExecutionResponse {
  id: string;
  workflow_id: string;
  status: ExecutionStatus;
  current_step: number;
  total_steps: number;
  input_parameters: Record<string, unknown> | null;
  output_data: Record<string, unknown> | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface WorkflowExecutionListResponse {
  items: WorkflowExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WorkflowExecutionListParams {
  workflow_id?: string;
  status?: ExecutionStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  agent_type: AgentType;
  version: string;
  capabilities: string[];
  configuration: Record<string, unknown> | null;
  status: AgentStatus;
  last_heartbeat_at: string | null;
  jobs_processed: number;
  created_at: string;
  updated_at: string;
}
export interface AgentCreateRequest {
  name: string;
  description?: string | null;
  agent_type: AgentType;
  version?: string;
  capabilities?: string[];
  configuration?: Record<string, unknown> | null;
  status?: AgentStatus;
}
export interface AgentUpdateRequest {
  name?: string;
  description?: string | null;
  version?: string;
  capabilities?: string[];
  configuration?: Record<string, unknown> | null;
  status?: AgentStatus;
}
export interface AgentListResponse {
  items: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AgentListParams {
  search?: string;
  agent_type?: AgentType;
  status?: AgentStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ConfigurationResponse {
  id: string;
  name: string;
  description: string | null;
  config_type: ConfigType;
  config_data: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ConfigurationCreateRequest {
  name: string;
  description?: string | null;
  config_type: ConfigType;
  config_data: Record<string, unknown>;
  is_active?: boolean;
}
export interface ConfigurationUpdateRequest {
  name?: string;
  description?: string | null;
  config_data?: Record<string, unknown>;
  is_active?: boolean;
}
export interface ConfigurationListResponse {
  items: ConfigurationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ConfigurationListParams {
  search?: string;
  config_type?: ConfigType;
  is_active?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface IntegrationResponse {
  id: string;
  name: string;
  description: string | null;
  integration_type: IntegrationType;
  connection_config: Record<string, unknown>;
  status: IntegrationStatus;
  last_connected_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface IntegrationCreateRequest {
  name: string;
  description?: string | null;
  integration_type: IntegrationType;
  connection_config: Record<string, unknown>;
  credentials?: Record<string, unknown> | null;
}
export interface IntegrationUpdateRequest {
  name?: string;
  description?: string | null;
  connection_config?: Record<string, unknown>;
  credentials?: Record<string, unknown> | null;
}
export interface IntegrationListResponse {
  items: IntegrationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface IntegrationListParams {
  search?: string;
  integration_type?: IntegrationType;
  status?: IntegrationStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface IntegrationTestResponse {
  success: boolean;
  message: string;
  latency_ms: number;
  tested_at: string;
}
export interface TrendDataPoint {
  date: string;
  count: number;
}
export interface DashboardStatsResponse {
  total_documents: number;
  documents_processed: number;
  documents_pending: number;
  documents_failed: number;
  extraction_jobs_running: number;
  extraction_jobs_completed: number;
  validation_success_rate: number;
  active_workflows: number;
  active_agents: number;
  connected_integrations: number;
  processing_trend: TrendDataPoint[];
}
export interface ActivityResponse {
  id: string;
  activity_type: ActivityType;
  entity_type: string;
  entity_id: string;
  entity_name: string;
  description: string;
  created_at: string;
}
export interface ActivityListResponse {
  items: ActivityResponse[];
}