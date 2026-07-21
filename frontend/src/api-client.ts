import type {
  Invitation,
  InvitationCreate,
  ProjectAssignment,
  ProjectCreate,
  ProjectStats,
  ProjectUpdate,
  ProjectWithStats,
  Task,
  TaskCreate,
  TaskUpdate,
  UserCreate,
  UserStats,
  UserUpdate,
  UserWithStats,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }
  return response.json();
}

// Health
export async function getHealth(): Promise<{ status: string }> {
  return request("/api/health");
}

// Projects
export async function getProjects(search?: string): Promise<ProjectWithStats[]> {
  const params = search ? `?search=${encodeURIComponent(search)}` : "";
  return request(`/api/projects${params}`);
}

export async function getProject(id: string): Promise<ProjectWithStats> {
  return request(`/api/projects/${id}`);
}

export async function createProject(data: ProjectCreate): Promise<ProjectWithStats> {
  return request("/api/projects", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProject(
  id: string,
  data: ProjectUpdate
): Promise<ProjectWithStats> {
  return request(`/api/projects/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteProject(id: string): Promise<{ status: string }> {
  return request(`/api/projects/${id}`, { method: "DELETE" });
}

export async function addProjectMember(
  projectId: string,
  userId: string
): Promise<{ status: string }> {
  return request(`/api/projects/${projectId}/members?user_id=${userId}`, {
    method: "POST",
  });
}

export async function removeProjectMember(
  projectId: string,
  userId: string
): Promise<{ status: string }> {
  return request(`/api/projects/${projectId}/members/${userId}`, {
    method: "DELETE",
  });
}

// Users
export async function getUsers(search?: string): Promise<UserWithStats[]> {
  const params = search ? `?search=${encodeURIComponent(search)}` : "";
  return request(`/api/users${params}`);
}

export async function getUser(id: string): Promise<UserWithStats> {
  return request(`/api/users/${id}`);
}

export async function createUser(data: UserCreate): Promise<UserWithStats> {
  return request("/api/users", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateUser(
  id: string,
  data: UserUpdate
): Promise<UserWithStats> {
  return request(`/api/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteUser(id: string): Promise<{ status: string }> {
  return request(`/api/users/${id}`, { method: "DELETE" });
}

export async function getUserProjects(userId: string): Promise<string[]> {
  return request(`/api/users/${userId}/projects`);
}

export async function updateUserProjects(
  userId: string,
  projectIds: string[]
): Promise<{ status: string }> {
  return request(`/api/users/${userId}/projects`, {
    method: "PUT",
    body: JSON.stringify(projectIds),
  });
}

// Invitations
export async function getInvitations(): Promise<Invitation[]> {
  return request("/api/invitations");
}

export async function createInvitation(
  data: InvitationCreate
): Promise<Invitation> {
  return request("/api/users/invite", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function resendInvitation(
  token: string
): Promise<{ status: string; email: string }> {
  return request(`/api/users/invite/${token}/resend`, { method: "POST" });
}

export async function revokeInvitation(
  token: string
): Promise<{ status: string }> {
  return request(`/api/users/invite/${token}`, { method: "DELETE" });
}

// Tasks
export async function getTasks(
  projectId?: string,
  assignedTo?: string
): Promise<Task[]> {
  const params = new URLSearchParams();
  if (projectId) params.append("project_id", projectId);
  if (assignedTo) params.append("assigned_to", assignedTo);
  const query = params.toString() ? `?${params.toString()}` : "";
  return request(`/api/tasks${query}`);
}

export async function createTask(data: TaskCreate): Promise<Task> {
  return request("/api/tasks", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTask(id: string, data: TaskUpdate): Promise<Task> {
  return request(`/api/tasks/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteTask(id: string): Promise<{ status: string }> {
  return request(`/api/tasks/${id}`, { method: "DELETE" });
}

// Statistics
export async function getProjectStats(): Promise<ProjectStats> {
  return request("/api/stats/projects");
}

export async function getUserStats(): Promise<UserStats> {
  return request("/api/stats/users");
}

// Assignments
export async function getAssignableProjects(): Promise<ProjectAssignment[]> {
  return request("/api/assignments/projects");
}
