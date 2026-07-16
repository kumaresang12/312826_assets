import type {
  WorklistPaginatedResponse,
  TaskResponse,
  CompleteTaskRequest,
  TaskPaginatedResponse,
  TaskCreateRequest,
  TaskUpdateRequest,
  ProjectPaginatedResponse,
  ProjectResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  ClientPaginatedResponse,
  ClientResponse,
  ClientCreateRequest,
  ClientUpdateRequest,
  ChatListResponse,
  ChatResponse,
  ChatDetailResponse,
  ChatCreateRequest,
  ArchiveChatRequest,
  ChatMessageRequest,
  ChatMessageResponse,
  UserProfileResponse,
  UserProfileUpdateRequest,
  DashboardStatsResponse,
  ActivityListResponse,
  FavoriteListResponse,
  FavoriteResponse,
  MarketplacePaginatedResponse,
  MarketplaceItemDetailResponse,
  InstallMarketplaceItemRequest,
  InstallationResponse,
  NotificationListResponse,
  NotificationResponse,
  MarkAllReadResponse,
  TaskStatus,
  ProjectStatus,
  ClientStatus,
} from "./types";

export const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(error.detail || error.message || "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Health
export async function healthCheck(): Promise<{ status: string }> {
  return request("/api/v1/health");
}

// Worklist
export async function getWorklist(params?: {
  search?: string;
  status?: TaskStatus;
  client_id?: string;
  project_id?: string;
  sort_by?: string;
  order?: "asc" | "desc";
  page?: number;
  page_size?: number;
}): Promise<WorklistPaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.status) query.set("status", params.status);
  if (params?.client_id) query.set("client_id", params.client_id);
  if (params?.project_id) query.set("project_id", params.project_id);
  if (params?.sort_by) query.set("sort_by", params.sort_by);
  if (params?.order) query.set("order", params.order);
  if (params?.page) query.set("page", params.page.toString());
  if (params?.page_size) query.set("page_size", params.page_size.toString());
  return request(`/api/v1/worklist?${query}`);
}

export async function completeTask(taskId: string, body?: CompleteTaskRequest): Promise<TaskResponse> {
  return request(`/api/v1/worklist/${taskId}/complete`, {
    method: "PUT",
    body: JSON.stringify(body || {}),
  });
}

export async function exportWorklist(params?: {
  format?: "csv" | "json";
  status?: TaskStatus;
}): Promise<TaskResponse[]> {
  const query = new URLSearchParams();
  if (params?.format) query.set("format", params.format);
  if (params?.status) query.set("status", params.status);
  return request(`/api/v1/worklist/export?${query}`);
}

// Tasks
export async function getTasks(params?: {
  project_id?: string;
  assignee_id?: string;
  status?: TaskStatus;
  page?: number;
  page_size?: number;
}): Promise<TaskPaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.project_id) query.set("project_id", params.project_id);
  if (params?.assignee_id) query.set("assignee_id", params.assignee_id);
  if (params?.status) query.set("status", params.status);
  if (params?.page) query.set("page", params.page.toString());
  if (params?.page_size) query.set("page_size", params.page_size.toString());
  return request(`/api/v1/tasks?${query}`);
}

export async function createTask(body: TaskCreateRequest): Promise<TaskResponse> {
  return request("/api/v1/tasks", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getTask(taskId: string): Promise<TaskResponse> {
  return request(`/api/v1/tasks/${taskId}`);
}

export async function updateTask(taskId: string, body: TaskUpdateRequest): Promise<TaskResponse> {
  return request(`/api/v1/tasks/${taskId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function deleteTask(taskId: string): Promise<void> {
  return request(`/api/v1/tasks/${taskId}`, { method: "DELETE" });
}

// Projects
export async function getProjects(params?: {
  client_id?: string;
  status?: ProjectStatus;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<ProjectPaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.client_id) query.set("client_id", params.client_id);
  if (params?.status) query.set("status", params.status);
  if (params?.search) query.set("search", params.search);
  if (params?.page) query.set("page", params.page.toString());
  if (params?.page_size) query.set("page_size", params.page_size.toString());
  return request(`/api/v1/projects?${query}`);
}

export async function createProject(body: ProjectCreateRequest): Promise<ProjectResponse> {
  return request("/api/v1/projects", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getProject(projectId: string): Promise<ProjectResponse> {
  return request(`/api/v1/projects/${projectId}`);
}

export async function updateProject(projectId: string, body: ProjectUpdateRequest): Promise<ProjectResponse> {
  return request(`/api/v1/projects/${projectId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function deleteProject(projectId: string): Promise<void> {
  return request(`/api/v1/projects/${projectId}`, { method: "DELETE" });
}

export async function addProjectToFavorites(projectId: string): Promise<FavoriteResponse> {
  return request(`/api/v1/projects/${projectId}/favorite`, { method: "POST" });
}

export async function removeProjectFromFavorites(projectId: string): Promise<void> {
  return request(`/api/v1/projects/${projectId}/favorite`, { method: "DELETE" });
}

// Clients
export async function getClients(params?: {
  tenant_id?: string;
  status?: ClientStatus;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<ClientPaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.tenant_id) query.set("tenant_id", params.tenant_id);
  if (params?.status) query.set("status", params.status);
  if (params?.search) query.set("search", params.search);
  if (params?.page) query.set("page", params.page.toString());
  if (params?.page_size) query.set("page_size", params.page_size.toString());
  return request(`/api/v1/clients?${query}`);
}

export async function createClient(body: ClientCreateRequest): Promise<ClientResponse> {
  return request("/api/v1/clients", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getClient(clientId: string): Promise<ClientResponse> {
  return request(`/api/v1/clients/${clientId}`);
}

export async function updateClient(clientId: string, body: ClientUpdateRequest): Promise<ClientResponse> {
  return request(`/api/v1/clients/${clientId}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function deleteClient(clientId: string): Promise<void> {
  return request(`/api/v1/clients/${clientId}`, { method: "DELETE" });
}

// Chats
export async function getChats(params?: {
  limit?: number;
  archived?: boolean;
  project_id?: string;
}): Promise<ChatListResponse> {
  const query = new URLSearchParams();
  if (params?.limit) query.set("limit", params.limit.toString());
  if (params?.archived !== undefined) query.set("archived", params.archived.toString());
  if (params?.project_id) query.set("project_id", params.project_id);
  return request(`/api/v1/chats?${query}`);
}

export async function createChat(body?: ChatCreateRequest): Promise<ChatResponse> {
  return request("/api/v1/chats", {
    method: "POST",
    body: JSON.stringify(body || {}),
  });
}

export async function getChat(chatId: string): Promise<ChatDetailResponse> {
  return request(`/api/v1/chats/${chatId}`);
}

export async function deleteChat(chatId: string): Promise<void> {
  return request(`/api/v1/chats/${chatId}`, { method: "DELETE" });
}

export async function archiveChat(chatId: string, body: ArchiveChatRequest): Promise<ChatResponse> {
  return request(`/api/v1/chats/${chatId}/archive`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function sendChatMessage(chatId: string, body: ChatMessageRequest): Promise<ChatMessageResponse> {
  return request(`/api/v1/chats/${chatId}/messages`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// User Profile
export async function getUserProfile(): Promise<UserProfileResponse> {
  return request("/api/v1/users/profile");
}

export async function updateUserProfile(body: UserProfileUpdateRequest): Promise<UserProfileResponse> {
  return request("/api/v1/users/profile", {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

// Dashboard
export async function getDashboardStats(): Promise<DashboardStatsResponse> {
  return request("/api/v1/dashboard/stats");
}

export async function getRecentActivity(limit?: number): Promise<ActivityListResponse> {
  const query = limit ? `?limit=${limit}` : "";
  return request(`/api/v1/dashboard/activity${query}`);
}

// Favorites
export async function getFavorites(type?: "project" | "chat" | "all"): Promise<FavoriteListResponse> {
  const query = type ? `?type=${type}` : "";
  return request(`/api/v1/favorites${query}`);
}

// Marketplace
export async function getMarketplaceItems(params?: {
  category?: string;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<MarketplacePaginatedResponse> {
  const query = new URLSearchParams();
  if (params?.category) query.set("category", params.category);
  if (params?.search) query.set("search", params.search);
  if (params?.page) query.set("page", params.page.toString());
  if (params?.page_size) query.set("page_size", params.page_size.toString());
  return request(`/api/v1/marketplace?${query}`);
}

export async function getMarketplaceItem(itemId: string): Promise<MarketplaceItemDetailResponse> {
  return request(`/api/v1/marketplace/${itemId}`);
}

export async function installMarketplaceItem(
  itemId: string,
  body?: InstallMarketplaceItemRequest
): Promise<InstallationResponse> {
  return request(`/api/v1/marketplace/${itemId}/install`, {
    method: "POST",
    body: JSON.stringify(body || {}),
  });
}

// Notifications
export async function getNotifications(params?: {
  unread_only?: boolean;
  limit?: number;
}): Promise<NotificationListResponse> {
  const query = new URLSearchParams();
  if (params?.unread_only !== undefined) query.set("unread_only", params.unread_only.toString());
  if (params?.limit) query.set("limit", params.limit.toString());
  return request(`/api/v1/notifications?${query}`);
}

export async function markNotificationRead(notificationId: string): Promise<NotificationResponse> {
  return request(`/api/v1/notifications/${notificationId}/read`, { method: "PATCH" });
}

export async function markAllNotificationsRead(): Promise<MarkAllReadResponse> {
  return request("/api/v1/notifications/read-all", { method: "PATCH" });
}
