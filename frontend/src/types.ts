export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface Player {
  id: string;
  username: string;
  email: string;
  status: PlayerStatus;
  prestige_level: number;
  total_playtime: number;
  games_played: number;
  highest_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface PlayerCreate {
  username: string;
  email: string;
  status?: PlayerStatus;
}

export interface PlayerUpdate {
  username?: string;
  status?: PlayerStatus;
  prestige_level?: number;
}

export interface GameSession {
  id: string;
  player_id: string;
  session_id: string;
  status: SessionStatus;
  biome: Biome;
  level_seed: string;
  score: number;
  duration: number;
  abilities_used: Record<string, number>;
  deaths: number;
  started_at: string;
  ended_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GameSessionCreate {
  player_id: string;
  biome: Biome;
  level_seed: string;
}

export interface GameSessionUpdate {
  status?: SessionStatus;
  score?: number;
  duration?: number;
  abilities_used?: Record<string, number>;
  deaths?: number;
  ended_at?: string;
}

export interface LeaderboardEntry {
  id: string;
  player_id: string;
  username: string;
  score: number;
  duration: number;
  biome: Biome;
  rank: number;
  category: LeaderboardCategory;
  region: Region;
  verified: boolean;
  achieved_at: string;
  created_at: string;
}

export interface PlayersListResponse {
  items: Player[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface SessionsListResponse {
  items: GameSession[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LeaderboardsListResponse {
  items: LeaderboardEntry[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PlayersListParams {
  search?: string;
  status?: PlayerStatus;
  prestige_level?: number;
  sort_by?: 'username' | 'prestige_level' | 'total_playtime' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface SessionsListParams {
  player_id?: string;
  status?: SessionStatus;
  biome?: Biome;
  sort_by?: 'started_at' | 'duration' | 'score';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface LeaderboardsListParams {
  category?: LeaderboardCategory;
  biome?: Biome;
  region?: Region;
  page?: number;
  page_size?: number;
}

export const PLAYER_STATUS_OPTIONS = ['active', 'inactive', 'banned'] as const;
export type PlayerStatus = typeof PLAYER_STATUS_OPTIONS[number];

export const SESSION_STATUS_OPTIONS = ['active', 'completed', 'abandoned'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];

export const BIOME_OPTIONS = ['forest', 'cavern', 'ruins'] as const;
export type Biome = typeof BIOME_OPTIONS[number];

export const LEADERBOARD_CATEGORY_OPTIONS = ['daily', 'weekly', 'monthly', 'alltime'] as const;
export type LeaderboardCategory = typeof LEADERBOARD_CATEGORY_OPTIONS[number];

export const REGION_OPTIONS = ['global', 'na', 'eu', 'asia'] as const;
export type Region = typeof REGION_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];