import type {
  AgentCreate,
  AgentUpdate,
  AgentResponse,
  AgentListResponse,
  AgentPreviewRequest,
  AgentPreviewResponse,
  GenerateInstructionsRequest,
  ImproveInstructionsRequest,
  GenerateInstructionsResponse,
  InstructionTemplateResponse,
  AIModelResponse,
  ModelRecommendationRequest,
  ModelRecommendationResponse,
  KnowledgeFileResponse,
  KnowledgeFileListResponse,
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_agents(params: {
  search?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<AgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_agent(data: AgentCreate): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_agent(agent_id: string, data: AgentUpdate): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_agent(agent_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function publish_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}/publish`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function preview_agent(agent_id: string, data: AgentPreviewRequest): Promise<AgentPreviewResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function clear_agent_preview(agent_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}/preview/clear`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function generate_agent_instructions(data: GenerateInstructionsRequest): Promise<GenerateInstructionsResponse> {
  const res = await fetch(`${API_BASE}/agents/instructions/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function improve_agent_instructions(data: ImproveInstructionsRequest): Promise<GenerateInstructionsResponse> {
  const res = await fetch(`${API_BASE}/agents/instructions/improve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_instruction_templates(): Promise<InstructionTemplateResponse[]> {
  const res = await fetch(`${API_BASE}/instruction-templates`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_instruction_template(template_id: string): Promise<InstructionTemplateResponse> {
  const res = await fetch(`${API_BASE}/instruction-templates/${template_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_ai_models(): Promise<AIModelResponse[]> {
  const res = await fetch(`${API_BASE}/ai-models`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_model_recommendation(model_id: string, data: ModelRecommendationRequest): Promise<ModelRecommendationResponse> {
  const res = await fetch(`${API_BASE}/ai-models/${model_id}/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_knowledge_files(params: {
  agent_id: string;
  page?: number;
  page_size?: number;
}): Promise<KnowledgeFileListResponse> {
  const q = new URLSearchParams();
  q.set('agent_id', params.agent_id);
  if (params.page !== undefined) q.set('page', String(params.page));
  if (params.page_size !== undefined) q.set('page_size', String(params.page_size));
  const res = await fetch(`${API_BASE}/knowledge-files?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_knowledge_file(agent_id: string, file: File): Promise<KnowledgeFileResponse> {
  const formData = new FormData();
  formData.append('agent_id', agent_id);
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/knowledge-files`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_knowledge_file(file_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/knowledge-files/${file_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}