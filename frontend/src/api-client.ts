import type {
  TaskListResponse, TaskResponse, TaskStatusUpdateRequest, TaskStatusUpdateResponse,
  FilterOptionsResponse, NavigationResponse, UserResponse,
  ClientListResponse, ClientResponse, ClientCreateRequest, ClientUpdateRequest,
  ProjectListResponse, ProjectResponse, ProjectDetailResponse, ProjectCreateRequest, ProjectUpdateRequest,
  ChatListResponse, ChatResponse, ChatDetailResponse, ChatCreateRequest, ChatArchiveRequest,
  ChatMessageRequest, ChatMessageResponse,
  FavoriteListResponse, FavoriteResponse, FavoriteCreateRequest,
  MarketplaceListResponse, MarketplaceItemResponse,
  DashboardStatsResponse, RecentActivityResponse,
  NotificationListResponse, NotificationResponse, MarkAllReadResponse,
  TaskStatus
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(error.detail || error.message || 'Request failed');
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Health
export async function getHealth() {
  return request<{ status: string; timestamp: string }>(`${API}/health`);
}

// Worklist Tasks
export async function getWorklistTasks(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: TaskStatus[];
  task_type?: string[];
  sort_by?: string;
  sort_order?: string;
}): Promise<TaskListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.sort_by) searchParams.set('sort_by', params.sort_by);
  if (params?.sort_order) searchParams.set('sort_order', params.sort_order);
  params?.client_id?.forEach(id => searchParams.append('client_id', id));
  params?.project_id?.forEach(id => searchParams.append('project_id', id));
  params?.status?.forEach(s => searchParams.append('status', s));
  params?.task_type?.forEach(t => searchParams.append('task_type', t));
  return request<TaskListResponse>(`${API}/worklist/tasks?${searchParams}`);
}

export async function getWorklistTask(taskId: string): Promise<TaskResponse> {
  return request<TaskResponse>(`${API}/worklist/tasks/${taskId}`);
}

export async function updateTaskStatus(taskId: string, data: TaskStatusUpdateRequest): Promise<TaskStatusUpdateResponse> {
  return request<TaskStatusUpdateResponse>(`${API}/worklist/tasks/${taskId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function getWorklistFilters(): Promise<FilterOptionsResponse> {
  return request<FilterOptionsResponse>(`${API}/worklist/filters`);
}

export function getExportUrl(params?: { search?: string; client_id?: string[]; status?: string[]; format?: string }) {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.format) searchParams.set('format', params.format);
  params?.client_id?.forEach(id => searchParams.append('client_id', id));
  params?.status?.forEach(s => searchParams.append('status', s));
  return `${API}/worklist/tasks/export?${searchParams}`;
}

// Navigation
export async function getNavigationData(): Promise<NavigationResponse> {
  return request<NavigationResponse>(`${API}/navigation`);
}

// Users
export async function getCurrentUser(): Promise<UserResponse> {
  return request<UserResponse>(`${API}/users/me`);
}

// Clients
export async function getClients(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  is_active?: boolean;
}): Promise<ClientListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.is_active !== undefined) searchParams.set('is_active', String(params.is_active));
  return request<ClientListResponse>(`${API}/clients?${searchParams}`);
}

export async function createClient(data: ClientCreateRequest): Promise<ClientResponse> {
  return request<ClientResponse>(`${API}/clients`, { method: 'POST', body: JSON.stringify(data) });
}

export async function getClient(clientId: string): Promise<ClientResponse> {
  return request<ClientResponse>(`${API}/clients/${clientId}`);
}

export async function updateClient(clientId: string, data: ClientUpdateRequest): Promise<ClientResponse> {
  return request<ClientResponse>(`${API}/clients/${clientId}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function deleteClient(clientId: string): Promise<void> {
  return request<void>(`${API}/clients/${clientId}`, { method: 'DELETE' });
}

// Projects
export async function getProjects(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  client_id?: string;
  status?: string;
  sort_by?: string;
  sort_order?: string;
}): Promise<ProjectListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.client_id) searchParams.set('client_id', params.client_id);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.sort_by) searchParams.set('sort_by', params.sort_by);
  if (params?.sort_order) searchParams.set('sort_order', params.sort_order);
  return request<ProjectListResponse>(`${API}/projects?${searchParams}`);
}

export async function createProject(data: ProjectCreateRequest): Promise<ProjectResponse> {
  return request<ProjectResponse>(`${API}/projects`, { method: 'POST', body: JSON.stringify(data) });
}

export async function getProject(projectId: string): Promise<ProjectDetailResponse> {
  return request<ProjectDetailResponse>(`${API}/projects/${projectId}`);
}

export async function updateProject(projectId: string, data: ProjectUpdateRequest): Promise<ProjectResponse> {
  return request<ProjectResponse>(`${API}/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function deleteProject(projectId: string): Promise<void> {
  return request<void>(`${API}/projects/${projectId}`, { method: 'DELETE' });
}

// Chats
export async function getChats(params?: {
  page?: number;
  page_size?: number;
  is_archived?: boolean;
  project_id?: string;
}): Promise<ChatListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.is_archived !== undefined) searchParams.set('is_archived', String(params.is_archived));
  if (params?.project_id) searchParams.set('project_id', params.project_id);
  return request<ChatListResponse>(`${API}/chats?${searchParams}`);
}

export async function createChat(data: ChatCreateRequest): Promise<ChatResponse> {
  return request<ChatResponse>(`${API}/chats`, { method: 'POST', body: JSON.stringify(data) });
}

export async function getChat(chatId: string): Promise<ChatDetailResponse> {
  return request<ChatDetailResponse>(`${API}/chats/${chatId}`);
}

export async function deleteChat(chatId: string): Promise<void> {
  return request<void>(`${API}/chats/${chatId}`, { method: 'DELETE' });
}

export async function archiveChat(chatId: string, data: ChatArchiveRequest): Promise<ChatResponse> {
  return request<ChatResponse>(`${API}/chats/${chatId}/archive`, { method: 'PATCH', body: JSON.stringify(data) });
}

export async function sendChatMessage(chatId: string, data: ChatMessageRequest): Promise<ChatMessageResponse> {
  return request<ChatMessageResponse>(`${API}/chats/${chatId}/messages`, { method: 'POST', body: JSON.stringify(data) });
}

// Favorites
export async function getFavorites(type?: string): Promise<FavoriteListResponse> {
  const searchParams = new URLSearchParams();
  if (type) searchParams.set('type', type);
  return request<FavoriteListResponse>(`${API}/favorites?${searchParams}`);
}

export async function addFavorite(data: FavoriteCreateRequest): Promise<FavoriteResponse> {
  return request<FavoriteResponse>(`${API}/favorites`, { method: 'POST', body: JSON.stringify(data) });
}

export async function removeFavorite(favoriteId: string): Promise<void> {
  return request<void>(`${API}/favorites/${favoriteId}`, { method: 'DELETE' });
}

// Marketplace
export async function getMarketplaceItems(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  category?: string;
  is_featured?: boolean;
}): Promise<MarketplaceListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.search) searchParams.set('search', params.search);
  if (params?.category) searchParams.set('category', params.category);
  if (params?.is_featured !== undefined) searchParams.set('is_featured', String(params.is_featured));
  return request<MarketplaceListResponse>(`${API}/marketplace?${searchParams}`);
}

export async function getMarketplaceItem(itemId: string): Promise<MarketplaceItemResponse> {
  return request<MarketplaceItemResponse>(`${API}/marketplace/${itemId}`);
}

// Dashboard
export async function getDashboardStats(): Promise<DashboardStatsResponse> {
  return request<DashboardStatsResponse>(`${API}/dashboard/stats`);
}

export async function getRecentActivity(limit?: number): Promise<RecentActivityResponse> {
  const searchParams = new URLSearchParams();
  if (limit) searchParams.set('limit', String(limit));
  return request<RecentActivityResponse>(`${API}/dashboard/recent-activity?${searchParams}`);
}

// Notifications
export async function getNotifications(params?: {
  page?: number;
  page_size?: number;
  is_read?: boolean;
}): Promise<NotificationListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.is_read !== undefined) searchParams.set('is_read', String(params.is_read));
  return request<NotificationListResponse>(`${API}/notifications?${searchParams}`);
}

export async function markNotificationRead(notificationId: string): Promise<NotificationResponse> {
  return request<NotificationResponse>(`${API}/notifications/${notificationId}/read`, { method: 'PATCH' });
}

export async function markAllNotificationsRead(): Promise<MarkAllReadResponse> {
  return request<MarkAllReadResponse>(`${API}/notifications/mark-all-read`, { method: 'PATCH' });
}
