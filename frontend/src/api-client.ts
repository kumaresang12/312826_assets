import type {
  ProjectListResponse,
  ProjectResponse,
  ProjectDetailResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  ProjectMemberResponse,
  AddProjectMemberRequest,
  UserListResponse,
  UserResponse,
  UserDetailResponse,
  UserCreateRequest,
  UserUpdateRequest,
  UserProjectsResponse,
  UpdateUserProjectsRequest,
  ResendInviteResponse,
  TaskListResponse,
  TaskResponse,
  TaskCreateRequest,
  TaskUpdateRequest,
  HealthResponse,
} from './types';

export const BASE = (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, '');

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json();
}

// Health
export async function healthCheck(): Promise<HealthResponse> {
  return request<HealthResponse>('/health');
}

// Projects
export async function listProjects(params?: {
  search?: string;
  status?: string;
  member_id?: string;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}): Promise<ProjectListResponse> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const query = searchParams.toString();
  return request<ProjectListResponse>(`/api/v1/projects${query ? `?${query}` : ''}`);
}

export async function createProject(data: ProjectCreateRequest): Promise<ProjectResponse> {
  return request<ProjectResponse>('/api/v1/projects', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getProject(projectId: string): Promise<ProjectDetailResponse> {
  return request<ProjectDetailResponse>(`/api/v1/projects/${projectId}`);
}

export async function updateProject(projectId: string, data: ProjectUpdateRequest): Promise<ProjectResponse> {
  return request<ProjectResponse>(`/api/v1/projects/${projectId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteProject(projectId: string): Promise<void> {
  return request<void>(`/api/v1/projects/${projectId}`, {
    method: 'DELETE',
  });
}

// Project Members
export async function addProjectMember(projectId: string, data: AddProjectMemberRequest): Promise<ProjectMemberResponse> {
  return request<ProjectMemberResponse>(`/api/v1/projects/${projectId}/members`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function removeProjectMember(projectId: string, userId: string): Promise<void> {
  return request<void>(`/api/v1/projects/${projectId}/members/${userId}`, {
    method: 'DELETE',
  });
}

// Users
export async function listUsers(params?: {
  search?: string;
  role?: string;
  status?: string;
  project_id?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}): Promise<UserListResponse> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const query = searchParams.toString();
  return request<UserListResponse>(`/api/v1/users${query ? `?${query}` : ''}`);
}

export async function createUser(data: UserCreateRequest): Promise<UserResponse> {
  return request<UserResponse>('/api/v1/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getUser(userId: string): Promise<UserDetailResponse> {
  return request<UserDetailResponse>(`/api/v1/users/${userId}`);
}

export async function updateUser(userId: string, data: UserUpdateRequest): Promise<UserResponse> {
  return request<UserResponse>(`/api/v1/users/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteUser(userId: string): Promise<void> {
  return request<void>(`/api/v1/users/${userId}`, {
    method: 'DELETE',
  });
}

export async function getUserProjects(userId: string): Promise<UserProjectsResponse> {
  return request<UserProjectsResponse>(`/api/v1/users/${userId}/projects`);
}

export async function updateUserProjects(userId: string, data: UpdateUserProjectsRequest): Promise<UserProjectsResponse> {
  return request<UserProjectsResponse>(`/api/v1/users/${userId}/projects`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function resendUserInvite(userId: string): Promise<ResendInviteResponse> {
  return request<ResendInviteResponse>(`/api/v1/users/${userId}/resend-invite`, {
    method: 'POST',
  });
}

// Tasks
export async function listTasks(params?: {
  search?: string;
  project_id?: string;
  assigned_to?: string;
  status?: string;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}): Promise<TaskListResponse> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  }
  const query = searchParams.toString();
  return request<TaskListResponse>(`/api/v1/tasks${query ? `?${query}` : ''}`);
}

export async function createTask(data: TaskCreateRequest): Promise<TaskResponse> {
  return request<TaskResponse>('/api/v1/tasks', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getTask(taskId: string): Promise<TaskResponse> {
  return request<TaskResponse>(`/api/v1/tasks/${taskId}`);
}

export async function updateTask(taskId: string, data: TaskUpdateRequest): Promise<TaskResponse> {
  return request<TaskResponse>(`/api/v1/tasks/${taskId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteTask(taskId: string): Promise<void> {
  return request<void>(`/api/v1/tasks/${taskId}`, {
    method: 'DELETE',
  });
}