import type {
  ChatResponse,
  ChatsResponse,
  ClientsResponse,
  CreateChatRequest,
  GroupedTaskQuery,
  GroupedTasksResponse,
  TaskQuery,
  TasksResponse,
  UserResponse,
  WorklistTaskResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type QueryParams = TaskQuery | GroupedTaskQuery | Record<string, string | number | string[] | undefined>;

function appendParams(path: string, params?: QueryParams): string {
  const searchParams = new URLSearchParams();

  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value === undefined || value === "") {
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item) {
          searchParams.append(key, item);
        }
      });
      return;
    }
    searchParams.set(key, String(value));
  });

  const query = searchParams.toString();
  return query ? `${path}?${query}` : path;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE}/api${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    ...options,
  });

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data && typeof data === "object" && "detail" in data ? String((data as { detail: unknown }).detail) : "Request failed";
    throw new Error(detail);
  }

  return data as T;
}

export async function getUser(): Promise<UserResponse> {
  return request<UserResponse>("/user");
}

export async function getTasks(params: TaskQuery = {}): Promise<TasksResponse> {
  return request<TasksResponse>(appendParams("/tasks", params));
}

export async function getGroupedTasks(params: GroupedTaskQuery = {}): Promise<GroupedTasksResponse> {
  return request<GroupedTasksResponse>(appendParams("/tasks/grouped", params));
}

export async function completeTask(taskId: string): Promise<WorklistTaskResponse> {
  return request<WorklistTaskResponse>(`/tasks/${taskId}/complete`, { method: "PATCH" });
}

export async function getClients(): Promise<ClientsResponse> {
  return request<ClientsResponse>("/clients");
}

export async function getChats(): Promise<ChatsResponse> {
  return request<ChatsResponse>("/chats");
}

export async function createChat(prompt: string): Promise<ChatResponse> {
  const payload: CreateChatRequest = { prompt };
  return request<ChatResponse>("/chats", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
