import type {
  WorklistPaginatedResponse,
  TaskStatusUpdateRequest,
  TaskStatusUpdateResponse,
  ClientPaginatedResponse,
  ClientCreateRequest,
  ClientResponse,
  ClientUpdateRequest,
  ProjectPaginatedResponse,
  ProjectCreateRequest,
  ProjectResponse,
  ProjectDetailResponse,
  ProjectUpdateRequest,
  FavoriteResponse,
  TaskPaginatedResponse,
  TaskCreateRequest,
  TaskResponse,
  TaskUpdateRequest,
  ChatPaginatedResponse,
  ChatCreateRequest,
  ChatResponse,
  ChatDetailResponse,
  ChatUpdateRequest,
  RecentChatsResponse,
  MessagePaginatedResponse,
  MessageCreateRequest,
  MessageResponse,
  ArchiveChatRequest,
  DashboardStatsResponse,
  RecentActivityResponse,
  FavoritePaginatedResponse,
  MarketplaceItemPaginatedResponse,
  MarketplaceItemDetailResponse,
  UserResponse,
  NavigationDataResponse,
  HealthResponse,
  TaskStatus,
  ProjectStatus,
  MarketplaceCategory,
} from './types';

const API_BASE = '/api/v1';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json();
}

// Health
export async function healthCheck(): Promise<HealthResponse> {
  return request<HealthResponse>(`${API_BASE}/health`);
}

// Worklist
export async function getWorklist(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  status?: TaskStatus;
  client_id?: string;
  project_id?: string;
  sort_by?: string;
  order?: string;
}): Promise<WorklistPaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.page_size) query.set('page_size', String(params.page_size));
  if (params?.search) query.set('search', params.search);
  if (params?.status) query.set('status', params.status);
  if (params?.client_id) query.set('client_id', params.client_id);
  if (params?.project_id) query.set('project_id', params.project_id);
  if (params?.sort_by) query.set('sort_by', params.sort_by);
  if (params?.order) query.set('order', params.order);
  return request<WorklistPaginatedResponse>(`${API_BASE}/worklist?${query}`);
}

export async function updateTaskStatus(taskId: string, data: TaskStatusUpdateRequest): Promise<TaskStatusUpdateResponse> {
  return request<TaskStatusUpdateResponse>(`${API_BASE}/worklist/${taskId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function exportWorklist(params?: {
  search?: string;
  status?: TaskStatus;
  format?: 'csv' | 'json';
}): Promise<Blob | WorklistPaginatedResponse['data']> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.status) query.set('status', params.status);
  if (params?.format) query.set('format', params.format);
  const res = await fetch(`${API_BASE}/worklist/export?${query}`);
  if (params?.format === 'json') {
    return res.json();
  }
  return res.blob();
}

// Clients
export async function getClients(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  sort_by?: string;
  order?: string;
}): Promise<ClientPaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.page_size) query.set('page_size', String(params.page_size));
  if (params?.search) query.set('search', params.search);
  if (params?.sort_by) query.set('sort_by', params.sort_by);
  if (params?.order) query.set('order', params.order);
  return request<ClientPaginatedResponse>(`${API_BASE}/clients?${query}`);
}

export async function createClient(data: ClientCreateRequest): Promise<ClientResponse> {
  return request<ClientResponse>(`${API_BASE}/clients`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getClient(clientId: string): Promise<ClientResponse> {
  return request<ClientResponse>(`${API_BASE}/clients/${clientId}`);
}

export async function updateClient(clientId: string, data: ClientUpdateRequest): Promise<ClientResponse> {
  return request<ClientResponse>(`${API_BASE}/clients/${clientId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteClient(clientId: string): Promise<void> {
  return request<void>(`${API_BASE}/clients/${clientId}`, { method: 'DELETE' });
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
}): Promise<ProjectPaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.page_size) query.set('page_size', String(params.page_size));
  if (params?.search) query.set('search', params.search);
  if (params?.client_id) query.set('client_id', params.client_id);
  if (params?.status) query.set('status', params.status);
  if (params?.sort_by) query.set('sort_by', params.sort_by);
  if (params?.order) query.set('order', params.order);
  return request<ProjectPaginatedResponse>(`${API_BASE}/projects?${query}`);
}

export async function createProject(data: ProjectCreateRequest): Promise<ProjectResponse> {
  return request<ProjectResponse>(`${API_BASE}/projects`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getProject(projectId: string): Promise<ProjectDetailResponse> {
  return request<ProjectDetailResponse>(`${API_BASE}/projects/${projectId}`);
}

export async function updateProject(projectId: string, data: ProjectUpdateRequest): Promise<ProjectResponse> {
  return request<ProjectResponse>(`${API_BASE}/projects/${projectId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteProject(projectId: string): Promise<void> {
  return request<void>(`${API_BASE}/projects/${projectId}`, { method: 'DELETE' });
}

export async function addProjectToFavorites(projectId: string): Promise<FavoriteResponse> {
  return request<FavoriteResponse>(`${API_BASE}/projects/${projectId}/favorite`, {
    method: 'POST',
  });
}

export async function removeProjectFromFavorites(projectId: string): Promise<void> {
  return request<void>(`${API_BASE}/projects/${projectId}/favorite`, { method: 'DELETE' });
}

// Tasks
export async function getTasks(params?: {
  page?: number;
  page_size?: number;
  step_id?: string;
  project_id?: string;
  assignee_id?: string;
  status?: TaskStatus;
  sort_by?: string;
  order?: string;
}): Promise<TaskPaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.page_size) query.set('page_size', String(params.page_size));
  if (params?.step_id) query.set('step_id', params.step_id);
  if (params?.project_id) query.set('project_id', params.project_id);
  if (params?.assignee_id) query.set('assignee_id', params.assignee_id);
  if (params?.status) query.set('status', params.status);
  if (params?.sort_by) query.set('sort_by', params.sort_by);
  if (params?.order) query.set('order', params.order);
  return request<TaskPaginatedResponse>(`${API_BASE}/tasks?${query}`);
}

export async function createTask(data: TaskCreateRequest): Promise<TaskResponse> {
  return request<TaskResponse>(`${API_BASE}/tasks`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getTask(taskId: string): Promise<TaskResponse> {
  return request<TaskResponse>(`${API_BASE}/tasks/${taskId}`);
}

export async function updateTask(taskId: string, data: TaskUpdateRequest): Promise<TaskResponse> {
  return request<TaskResponse>(`${API_BASE}/tasks/${taskId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteTask(taskId: string): Promise<void> {
  return request<void>(`${API_BASE}/tasks/${taskId}`, { method: 'DELETE' });
}

// Chats
export async function getChats(params?: {
  page?: number;
  page_size?: number;
  is_archived?: boolean;
  project_id?: string;
  search?: string;
  sort_by?: string;
  order?: string;
}): Promise<ChatPaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.page_size) query.set('page_size', String(params.page_size));
  if (params?.is_archived !== undefined) query.set('is_archived', String(params.is_archived));
  if (params?.project_id) query.set('project_id', params.project_id);
  if (params?.search) query.set('search', params.search);
  if (params?.sort_by) query.set('sort_by', params.sort_by);
  if (params?.order) query.set('order', params.order);
  return request<ChatPaginatedResponse>(`${API_BASE}/chats?${query}`);
}

export async function createChat(data: ChatCreateRequest): Promise<ChatResponse> {
  return request<ChatResponse>(`${API_BASE}/chats`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getRecentChats(limit?: number): Promise<RecentChatsResponse> {
  const query = limit ? `?limit=${limit}` : '';
  return request<RecentChatsResponse>(`${API_BASE}/chats/recent${query}`);
}

export async function getChat(chatId: string): Promise<ChatDetailResponse> {
  return request<ChatDetailResponse>(`${API_BASE}/chats/${chatId}`);
}

export async function updateChat(chatId: string, data: ChatUpdateRequest): Promise<ChatResponse> {
  return request<ChatResponse>(`${API_BASE}/chats/${chatId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteChat(chatId: string): Promise<void> {
  return request<void>(`${API_BASE}/chats/${chatId}`, { method: 'DELETE' });
}

export async function archiveChat(chatId: string, data: ArchiveChatRequest): Promise<ChatResponse> {
  return request<ChatResponse>(`${API_BASE}/chats/${chatId}/archive`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function getChatMessages(chatId: string, params?: {
  page?: number;
  page_size?: number;
}): Promise<MessagePaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.page_size) query.set('page_size', String(params.page_size));
  return request<MessagePaginatedResponse>(`${API_BASE}/chats/${chatId}/messages?${query}`);
}

export async function createChatMessage(chatId: string, data: MessageCreateRequest): Promise<MessageResponse> {
  return request<MessageResponse>(`${API_BASE}/chats/${chatId}/messages`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Dashboard
export async function getDashboardStats(): Promise<DashboardStatsResponse> {
  return request<DashboardStatsResponse>(`${API_BASE}/dashboard/stats`);
}

export async function getRecentActivity(limit?: number): Promise<RecentActivityResponse> {
  const query = limit ? `?limit=${limit}` : '';
  return request<RecentActivityResponse>(`${API_BASE}/dashboard/activity${query}`);
}

// Favorites
export async function getFavorites(params?: {
  page?: number;
  page_size?: number;
}): Promise<FavoritePaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.page_size) query.set('page_size', String(params.page_size));
  return request<FavoritePaginatedResponse>(`${API_BASE}/favorites?${query}`);
}

// Marketplace
export async function getMarketplaceItems(params?: {
  page?: number;
  page_size?: number;
  search?: string;
  category?: MarketplaceCategory;
  sort_by?: string;
  order?: string;
}): Promise<MarketplaceItemPaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.page_size) query.set('page_size', String(params.page_size));
  if (params?.search) query.set('search', params.search);
  if (params?.category) query.set('category', params.category);
  if (params?.sort_by) query.set('sort_by', params.sort_by);
  if (params?.order) query.set('order', params.order);
  return request<MarketplaceItemPaginatedResponse>(`${API_BASE}/marketplace?${query}`);
}

export async function getMarketplaceItem(itemId: string): Promise<MarketplaceItemDetailResponse> {
  return request<MarketplaceItemDetailResponse>(`${API_BASE}/marketplace/${itemId}`);
}

// User
export async function getCurrentUser(): Promise<UserResponse> {
  return request<UserResponse>(`${API_BASE}/users/me`);
}

// Navigation
export async function getNavigationData(): Promise<NavigationDataResponse> {
  return request<NavigationDataResponse>(`${API_BASE}/navigation`);
}