import type { 
  HealthResponse,
  CharacterRequest,
  CharacterResponse,
  CharacterListParams,
  CharacterListResponse,
  QuestRequest,
  QuestResponse,
  QuestListParams,
  QuestListResponse,
  ItemRequest,
  ItemResponse,
  ItemListParams,
  ItemListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_characters(params: CharacterListParams = {}): Promise<CharacterListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/characters?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_character(data: CharacterRequest): Promise<CharacterResponse> {
  const res = await fetch(`${BASE}/api/v1/characters`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_character(id: string): Promise<CharacterResponse> {
  const res = await fetch(`${BASE}/api/v1/characters/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_character(id: string, data: CharacterRequest): Promise<CharacterResponse> {
  const res = await fetch(`${BASE}/api/v1/characters/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_character(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/characters/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_quests(params: QuestListParams = {}): Promise<QuestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/quests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_quest(data: QuestRequest): Promise<QuestResponse> {
  const res = await fetch(`${BASE}/api/v1/quests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_quest(id: string): Promise<QuestResponse> {
  const res = await fetch(`${BASE}/api/v1/quests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_quest(id: string, data: QuestRequest): Promise<QuestResponse> {
  const res = await fetch(`${BASE}/api/v1/quests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_quest(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/quests/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_items(params: ItemListParams = {}): Promise<ItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_item(data: ItemRequest): Promise<ItemResponse> {
  const res = await fetch(`${BASE}/api/v1/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_item(id: string): Promise<ItemResponse> {
  const res = await fetch(`${BASE}/api/v1/items/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_item(id: string, data: ItemRequest): Promise<ItemResponse> {
  const res = await fetch(`${BASE}/api/v1/items/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_item(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/items/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}