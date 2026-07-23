import type { 
  Player, 
  PlayerCreate, 
  PlayerUpdate, 
  PlayersListParams, 
  PlayersListResponse,
  GameSession,
  GameSessionCreate,
  GameSessionUpdate,
  SessionsListParams,
  SessionsListResponse,
  LeaderboardEntry,
  LeaderboardsListParams,
  LeaderboardsListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_players(params: PlayersListParams = {}): Promise<PlayersListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/players?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_player(data: PlayerCreate): Promise<Player> {
  const res = await fetch(`${BASE}/api/v1/players`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_player(id: string): Promise<Player> {
  const res = await fetch(`${BASE}/api/v1/players/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_player(id: string, data: PlayerUpdate): Promise<Player> {
  const res = await fetch(`${BASE}/api/v1/players/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_player(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/players/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_sessions(params: SessionsListParams = {}): Promise<SessionsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/sessions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_session(data: GameSessionCreate): Promise<GameSession> {
  const res = await fetch(`${BASE}/api/v1/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_session(id: string): Promise<GameSession> {
  const res = await fetch(`${BASE}/api/v1/sessions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_session(id: string, data: GameSessionUpdate): Promise<GameSession> {
  const res = await fetch(`${BASE}/api/v1/sessions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_session(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/sessions/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_leaderboards(params: LeaderboardsListParams = {}): Promise<LeaderboardsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/leaderboards?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leaderboard_entry(id: string): Promise<LeaderboardEntry> {
  const res = await fetch(`${BASE}/api/v1/leaderboards/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}