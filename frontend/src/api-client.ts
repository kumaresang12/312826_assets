import type {
  User,
  UserCreate,
  UserUpdate,
  UserWithProjects,
  UserStats,
  ProjectWithDetails,
  ProjectCreate,
  ProjectUpdate,
  ProjectStats,
  Task,
  TaskCreate,
  TaskUpdate,
  ProjectMember,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// --- Users API ---

export async function getUsers(search?: string): Promise<UserWithProjects[]> {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  const url = `${BASE}/api/users${params.toString() ? '?' + params.toString() : ''}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch users');
  return res.json();
}

export async function getUserStats(): Promise<UserStats> {
  const res = await fetch(`${BASE}/api/users/stats`);
  if (!res.ok) throw new Error('Failed to fetch user stats');
  return res.json();
}

export async function getUser(userId: string): Promise<UserWithProjects> {
  const res = await fetch(`${BASE}/api/users/${userId}`);
  if (!res.ok) throw new Error('Failed to fetch user');
  return res.json();
}

export async function createUser(data: UserCreate): Promise<User> {
  const res = await fetch(`${BASE}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.detail || 'Failed to create user');
  }
  return res.json();
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  const res = await fetch(`${BASE}/api/users/${userId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.detail || 'Failed to update user');
  }
  return res.json();
}

export async function deleteUser(userId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/users/${userId}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.detail || 'Failed to delete user');
  }
}

export async function resendInvite(userId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/users/${userId}/resend-invite`, {
    method: 'POST',
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.detail || 'Failed to resend invite');
  }
}

export async function revokeInvite(userId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/users/${userId}/revoke-invite`, {
    method: 'POST',
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.detail || 'Failed to revoke invite');
  }
}

export async function assignUserProjects(userId: string, projectIds: string[]): Promise<UserWithProjects> {
  const res = await fetch(`${BASE}/api/users/${userId}/projects`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(projectIds),
  });
  if (!res.ok) throw new Error('Failed to assign projects');
  return res.json();
}

// --- Projects API ---

export async function getProjects(search?: string): Promise<ProjectWithDetails[]> {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  const url = `${BASE}/api/projects${params.toString() ? '?' + params.toString() : ''}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch projects');
  return res.json();
}

export async function getProjectStats(): Promise<ProjectStats> {
  const res = await fetch(`${BASE}/api/projects/stats`);
  if (!res.ok) throw new Error('Failed to fetch project stats');
  return res.json();
}

export async function getProject(projectId: string): Promise<ProjectWithDetails> {
  const res = await fetch(`${BASE}/api/projects/${projectId}`);
  if (!res.ok) throw new Error('Failed to fetch project');
  return res.json();
}

export async function createProject(data: ProjectCreate): Promise<ProjectWithDetails> {
  const res = await fetch(`${BASE}/api/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create project');
  return res.json();
}

export async function updateProject(projectId: string, data: ProjectUpdate): Promise<ProjectWithDetails> {
  const res = await fetch(`${BASE}/api/projects/${projectId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update project');
  return res.json();
}

export async function deleteProject(projectId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/projects/${projectId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete project');
}

export async function addProjectMember(projectId: string, userId: string): Promise<ProjectMember> {
  const res = await fetch(`${BASE}/api/projects/${projectId}/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: userId }),
  });
  if (!res.ok) throw new Error('Failed to add member');
  return res.json();
}

export async function removeProjectMember(projectId: string, userId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/projects/${projectId}/members/${userId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to remove member');
}

// --- Tasks API ---

export async function getProjectTasks(projectId: string): Promise<Task[]> {
  const res = await fetch(`${BASE}/api/projects/${projectId}/tasks`);
  if (!res.ok) throw new Error('Failed to fetch tasks');
  return res.json();
}

export async function getUserTasks(userId: string): Promise<Task[]> {
  const res = await fetch(`${BASE}/api/users/${userId}/tasks`);
  if (!res.ok) throw new Error('Failed to fetch tasks');
  return res.json();
}

export async function createTask(data: TaskCreate): Promise<Task> {
  const res = await fetch(`${BASE}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create task');
  return res.json();
}

export async function updateTask(taskId: string, data: TaskUpdate): Promise<Task> {
  const res = await fetch(`${BASE}/api/tasks/${taskId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update task');
  return res.json();
}

export async function deleteTask(taskId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/tasks/${taskId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete task');
}
