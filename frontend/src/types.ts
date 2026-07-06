export interface HealthResponse {
  status: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const RACE_OPTIONS = ['Hylian', 'Zora', 'Goron', 'Sheikah', 'Gerudo'] as const;
export type Race = typeof RACE_OPTIONS[number];

export interface CharacterRequest {
  name: string;
  race: Race;
  level: number;
  health?: number;
  stamina?: number;
  current_location?: string;
  description?: string;
}

export interface CharacterResponse {
  id: string;
  name: string;
  race: Race;
  level: number;
  health: number;
  stamina: number;
  current_location: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface CharacterListParams {
  search?: string;
  race?: Race;
  location?: string;
  sort_by?: 'name' | 'level' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CharacterListResponse {
  data: CharacterResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const DIFFICULTY_OPTIONS = ['easy', 'medium', 'hard', 'legendary'] as const;
export type Difficulty = typeof DIFFICULTY_OPTIONS[number];

export const STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'failed'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export interface QuestRequest {
  title: string;
  description?: string;
  difficulty: Difficulty;
  status: Status;
  reward_rupees?: number;
  reward_items?: string[];
  location?: string;
}

export interface QuestResponse {
  id: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  status: Status;
  reward_rupees: number;
  reward_items: string[];
  location: string;
  created_at: string;
  updated_at: string;
}

export interface QuestListParams {
  search?: string;
  status?: Status;
  difficulty?: Difficulty;
  sort_by?: 'title' | 'difficulty' | 'reward_rupees' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface QuestListResponse {
  data: QuestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const CATEGORY_OPTIONS = ['weapon', 'armor', 'consumable', 'material', 'key_item'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const RARITY_OPTIONS = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
export type Rarity = typeof RARITY_OPTIONS[number];

export interface ItemRequest {
  name: string;
  description?: string;
  category: Category;
  rarity: Rarity;
  value?: number;
  stack_size?: number;
  is_tradeable?: boolean;
}

export interface ItemResponse {
  id: string;
  name: string;
  description: string;
  category: Category;
  rarity: Rarity;
  value: number;
  stack_size: number;
  is_tradeable: boolean;
  created_at: string;
  updated_at: string;
}

export interface ItemListParams {
  search?: string;
  category?: Category;
  rarity?: Rarity;
  sort_by?: 'name' | 'value' | 'rarity' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ItemListResponse {
  data: ItemResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}