import type {
  AgentResponse, AgentCreateRequest, AgentUpdateRequest, AgentListResponse, AgentListParams,
  AgentTestRequest, AgentTestResponse,
  KnowledgeFileResponse, KnowledgeFileCreateRequest, KnowledgeFileListResponse, KnowledgeFileListParams,
  MarketplaceAgentResponse, MarketplaceListResponse, MarketplaceListParams,
  FavoriteResponse, FavoriteCreateRequest, FavoriteListResponse, FavoriteListParams,
  ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListResponse, ProjectListParams,
  WorklistItemResponse, WorklistItemCreateRequest, WorklistItemUpdateRequest, WorklistItemListResponse, WorklistItemListParams,
  DashboardStatsResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_agent(data: AgentCreateRequest): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent(agent_id: string, data: AgentUpdateRequest): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_agent(agent_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function publish_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}/publish`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function test_agent(agent_id: string, data: AgentTestRequest): Promise<AgentTestResponse> {
  const res = await fetch(`${BASE}/api/v1/agents/${agent_id}/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_knowledge_files(params: KnowledgeFileListParams): Promise<KnowledgeFileListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/knowledge-files?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_knowledge_file(data: KnowledgeFileCreateRequest): Promise<KnowledgeFileResponse> {
  const res = await fetch(`${BASE}/api/v1/knowledge-files`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_knowledge_file(file_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/knowledge-files/${file_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_marketplace_agents(params: MarketplaceListParams = {}): Promise<MarketplaceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/marketplace?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_marketplace_agent(agent_id: string): Promise<MarketplaceAgentResponse> {
  const res = await fetch(`${BASE}/api/v1/marketplace/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_favorite(data: FavoriteCreateRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, data: ProjectUpdateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_worklist_items(params: WorklistItemListParams = {}): Promise<WorklistItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_worklist_item(data: WorklistItemCreateRequest): Promise<WorklistItemResponse> {
  const res = await fetch(`${BASE}/api/v1/worklist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_item(item_id: string): Promise<WorklistItemResponse> {
  const res = await fetch(`${BASE}/api/v1/worklist/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_worklist_item(item_id: string, data: WorklistItemUpdateRequest): Promise<WorklistItemResponse> {
  const res = await fetch(`${BASE}/api/v1/worklist/${item_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_worklist_item(item_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/worklist/${item_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}