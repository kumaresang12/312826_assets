import type {
  WorklistTaskListResponse, TaskStatusUpdateRequest, TaskStatusUpdateResponse,
  RecentChatsResponse, ChatListResponse, CreateChatRequest, ChatResponse, ChatDetailResponse,
  ArchiveChatRequest, SendMessageRequest, ChatMessageResponse,
  ProjectListResponse, CreateProjectRequest, ProjectResponse, ProjectDetailResponse, UpdateProjectRequest,
  FavoriteResponse, FavoriteListResponse, ClientListResponse,
  DashboardStatsResponse, ActivityListResponse,
  MarketplaceItemListResponse, MarketplaceItemDetailResponse,
  ArchiveListResponse, RestoreArchiveResponse, UserProfileResponse,
  TaskStatus, ProjectStatus, MarketplaceCategory
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(error.detail || error.message || 'Request failed');
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Health
export async function healthCheck(): Promise<{ status: string }> {
  return fetchJson(`${API}/health`);
}

// Worklist
export async function getWorklistTasks(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  sort_by?: string;
  order?: string;
  status?: TaskStatus;
}): Promise<WorklistTaskListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.sort_by) searchParams.set('sort_by', params.sort_by);
  if (params?.order) searchParams.set('order', params.order);
  if (params?.status) searchParams.set('status', params.status);
  return fetchJson(`${API}/worklist/tasks?${searchParams}`);
}

export async function updateTaskStatus(taskId: string, body: TaskStatusUpdateRequest): Promise<TaskStatusUpdateResponse> {
  return fetchJson(`${API}/worklist/tasks/${taskId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function exportWorklistTasks(params?: {
  search?: string;
  status?: TaskStatus;
  format?: 'json' | 'csv';
}): Promise<Blob | unknown[]> {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.format) searchParams.set('format', params.format);
  
  if (params?.format === 'csv') {
    const res = await fetch(`${API}/worklist/tasks/export?${searchParams}`);
    return res.blob();
  }
  return fetchJson(`${API}/worklist/tasks/export?${searchParams}`);
}

// Navigation
export async function getRecentChats(limit?: number): Promise<RecentChatsResponse> {
  const searchParams = new URLSearchParams();
  if (limit) searchParams.set('limit', String(limit));
  return fetchJson(`${API}/navigation/recent-chats?${searchParams}`);
}

// Chats
export async function getChats(params?: {
  page?: number;
  page_size?: number;
  project_id?: string;
  archived?: boolean;
}): Promise<ChatListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.project_id) searchParams.set('project_id', params.project_id);
  if (params?.archived !== undefined) searchParams.set('archived', String(params.archived));
  return fetchJson(`${API}/chats?${searchParams}`);
}

export async function createChat(body: CreateChatRequest): Promise<ChatResponse> {
  return fetchJson(`${API}/chats`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function getChat(chatId: string): Promise<ChatDetailResponse> {
  return fetchJson(`${API}/chats/${chatId}`);
}

export async function deleteChat(chatId: string): Promise<void> {
  return fetchJson(`${API}/chats/${chatId}`, { method: 'DELETE' });
}

export async function archiveChat(chatId: string, body: ArchiveChatRequest): Promise<ChatResponse> {
  return fetchJson(`${API}/chats/${chatId}/archive`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function sendChatMessage(chatId: string, body: SendMessageRequest): Promise<ChatMessageResponse> {
  return fetchJson(`${API}/chats/${chatId}/messages`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// Projects
export async function getProjects(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  client_id?: string;
  status?: ProjectStatus;
  sort_by?: string;
  order?: string;
}): Promise<ProjectListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.client_id) searchParams.set('client_id', params.client_id);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.sort_by) searchParams.set('sort_by', params.sort_by);
  if (params?.order) searchParams.set('order', params.order);
  return fetchJson(`${API}/projects?${searchParams}`);
}

export async function createProject(body: CreateProjectRequest): Promise<ProjectResponse> {
  return fetchJson(`${API}/projects`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function getProject(projectId: string): Promise<ProjectDetailResponse> {
  return fetchJson(`${API}/projects/${projectId}`);
}

export async function updateProject(projectId: string, body: UpdateProjectRequest): Promise<ProjectResponse> {
  return fetchJson(`${API}/projects/${projectId}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function deleteProject(projectId: string): Promise<void> {
  return fetchJson(`${API}/projects/${projectId}`, { method: 'DELETE' });
}

export async function addProjectToFavorites(projectId: string): Promise<FavoriteResponse> {
  return fetchJson(`${API}/projects/${projectId}/favorite`, { method: 'POST' });
}

export async function removeProjectFromFavorites(projectId: string): Promise<void> {
  return fetchJson(`${API}/projects/${projectId}/favorite`, { method: 'DELETE' });
}

// Clients
export async function getClients(params?: {
  page?: number;
  page_size?: number;
  search?: string;
}): Promise<ClientListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.search) searchParams.set('search', params.search);
  return fetchJson(`${API}/clients?${searchParams}`);
}

// Dashboard
export async function getDashboardStats(): Promise<DashboardStatsResponse> {
  return fetchJson(`${API}/dashboard/stats`);
}

export async function getDashboardActivity(limit?: number): Promise<ActivityListResponse> {
  const searchParams = new URLSearchParams();
  if (limit) searchParams.set('limit', String(limit));
  return fetchJson(`${API}/dashboard/activity?${searchParams}`);
}

// Favorites
export async function getFavorites(params?: {
  page?: number;
  page_size?: number;
}): Promise<FavoriteListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  return fetchJson(`${API}/favorites?${searchParams}`);
}

// Marketplace
export async function getMarketplaceItems(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  category?: MarketplaceCategory;
  sort_by?: string;
  order?: string;
}): Promise<MarketplaceItemListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.category) searchParams.set('category', params.category);
  if (params?.sort_by) searchParams.set('sort_by', params.sort_by);
  if (params?.order) searchParams.set('order', params.order);
  return fetchJson(`${API}/marketplace/items?${searchParams}`);
}

export async function getMarketplaceItem(itemId: string): Promise<MarketplaceItemDetailResponse> {
  return fetchJson(`${API}/marketplace/items/${itemId}`);
}

// Archives
export async function getArchives(params?: {
  page?: number;
  page_size?: number;
  type?: string;
  search?: string;
}): Promise<ArchiveListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.type) searchParams.set('type', params.type);
  if (params?.search) searchParams.set('search', params.search);
  return fetchJson(`${API}/archives?${searchParams}`);
}

export async function restoreArchive(archiveId: string): Promise<RestoreArchiveResponse> {
  return fetchJson(`${API}/archives/${archiveId}/restore`, { method: 'POST' });
}

// Users
export async function getCurrentUser(): Promise<UserProfileResponse> {
  return fetchJson(`${API}/users/me`);
}
