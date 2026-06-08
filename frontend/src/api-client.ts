import type {
  Task,
  TaskListResponse,
  TaskListParams,
  TaskStatusUpdate,
  GroupedTasksResponse,
  Client,
  ClientCreate,
  ClientUpdate,
  ClientListResponse,
  ClientListParams,
  Project,
  ProjectCreate,
  ProjectUpdate,
  ProjectListResponse,
  ProjectListParams,
  FavoriteToggle,
  ArchiveToggle,
  MarketplaceItem,
  MarketplaceItemCreate,
  MarketplaceItemUpdate,
  MarketplaceListResponse,
  MarketplaceListParams,
  FavoritesListResponse,
  FavoritesListParams,
  DashboardStats,
  RecentActivityResponse,
  ArchivesListResponse,
  ArchivesListParams,
  CategoriesResponse,
} from './types';
const API_BASE = '';
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_tasks_grouped(params: TaskListParams = {}): Promise<GroupedTasksResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/tasks/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(id: string): Promise<Task> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task_status(id: string, data: TaskStatusUpdate): Promise<Task> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_tasks(params: TaskListParams & { format?: 'csv' | 'json' } = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/tasks/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function get_clients(params: ClientListParams = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_client(data: ClientCreate): Promise<Client> {
  const res = await fetch(`${API_BASE}/api/v1/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_client(id: string): Promise<Client> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_client(id: string, data: ClientUpdate): Promise<Client> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_client(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(data: ProjectCreate): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(id: string, data: ProjectUpdate): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function toggle_project_favorite(id: string, data: FavoriteToggle): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${id}/favorite`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function toggle_project_archive(id: string, data: ArchiveToggle): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${id}/archive`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_items(params: MarketplaceListParams = {}): Promise<MarketplaceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/marketplace?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_categories(): Promise<CategoriesResponse> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_marketplace_item(data: MarketplaceItemCreate): Promise<MarketplaceItem> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_item(id: string): Promise<MarketplaceItem> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_marketplace_item(id: string, data: MarketplaceItemUpdate): Promise<MarketplaceItem> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_marketplace_item(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function toggle_marketplace_favorite(id: string, data: FavoriteToggle): Promise<MarketplaceItem> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/${id}/favorite`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_favorites(params: FavoritesListParams = {}): Promise<FavoritesListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_activity(limit: number = 10): Promise<RecentActivityResponse> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/recent-activity?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_archives(params: ArchivesListParams = {}): Promise<ArchivesListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/archives?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}