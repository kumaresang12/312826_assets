export const AGENT_TYPE_OPTIONS = ['extractor', 'validator', 'transformer', 'classifier', 'router'] as const;
export type AgentType = typeof AGENT_TYPE_OPTIONS[number];

export const INTEGRATION_TYPE_OPTIONS = ['webhook', 'api', 'database', 'file_system', 'email'] as const;
export type IntegrationType = typeof INTEGRATION_TYPE_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['invoice', 'receipt', 'contract', 'form', 'report'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const RULE_TYPE_OPTIONS = ['required', 'format', 'range', 'custom', 'regex'] as const;
export type RuleType = typeof RULE_TYPE_OPTIONS[number];

export const EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];

export const WORKFLOW_RUN_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'cancelled'] as const;
export type WorkflowRunStatus = typeof WORKFLOW_RUN_STATUS_OPTIONS[number];

export interface AgentResponse {
  id: string;
  name: string;
  agent_type: AgentType;
  is_active: boolean;
  description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAgentInput {
  name: string;
  agent_type: AgentType;
  description?: string | null;
}

export interface UpdateAgentInput {
  name?: string;
  agent_type?: AgentType;
  description?: string | null;
  is_active?: boolean;
}

export interface AgentListResponse {
  items: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface IntegrationResponse {
  id: string;
  name: string;
  integration_type: IntegrationType;
  is_active: boolean;
  description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateIntegrationInput {
  name: string;
  integration_type: IntegrationType;
  description?: string | null;
}

export interface UpdateIntegrationInput {
  name?: string;
  integration_type?: IntegrationType;
  description?: string | null;
  is_active?: boolean;
}

export interface IntegrationListResponse {
  items: IntegrationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface WorkflowResponse {
  id: string;
  name: string;
  description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateWorkflowInput {
  name: string;
  description?: string | null;
}

export interface UpdateWorkflowInput {
  name?: string;
  description?: string | null;
}

export interface WorkflowListResponse {
  items: WorkflowResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PipelineResponse {
  id: string;
  name: string;
  description?: string | null;
  steps: Record<string, unknown>[];
  created_at: string;
  updated_at: string;
}

export interface CreatePipelineInput {
  name: string;
  description?: string | null;
  steps?: Record<string, unknown>[];
}

export interface UpdatePipelineInput {
  name?: string;
  description?: string | null;
  steps?: Record<string, unknown>[];
}

export interface PipelineListResponse {
  items: PipelineResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ExtractionConfigResponse {
  id: string;
  name: string;
  document_type: DocumentType;
  is_active: boolean;
  description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateExtractionConfigInput {
  name: string;
  document_type: DocumentType;
  description?: string | null;
}

export interface UpdateExtractionConfigInput {
  name?: string;
  document_type?: DocumentType;
  description?: string | null;
  is_active?: boolean;
}

export interface ExtractionConfigListResponse {
  items: ExtractionConfigResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ValidationRuleResponse {
  id: string;
  name: string;
  rule_type: RuleType;
  is_active: boolean;
  description?: string | null;
  error_message?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateValidationRuleInput {
  name: string;
  rule_type: RuleType;
  description?: string | null;
  error_message?: string | null;
}

export interface UpdateValidationRuleInput {
  name?: string;
  rule_type?: RuleType;
  description?: string | null;
  error_message?: string | null;
  is_active?: boolean;
}

export interface ValidationRuleListResponse {
  items: ValidationRuleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ExecutionResponse {
  id: string;
  pipeline_id: string;
  status: ExecutionStatus;
  started_at?: string | null;
  completed_at?: string | null;
  error_message?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExecutionListResponse {
  items: ExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface WorkflowRunResponse {
  id: string;
  workflow_id: string;
  status: WorkflowRunStatus;
  started_at?: string | null;
  completed_at?: string | null;
  error_message?: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkflowRunListResponse {
  items: WorkflowRunResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_agents: number;
  total_pipelines: number;
  total_executions: number;
  total_workflows: number;
  recent_executions: ExecutionResponse[];
}