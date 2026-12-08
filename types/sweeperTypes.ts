export interface SweeperUser {
  id: string
  username: string
  emoji: string
  coin_count: number
  auth_user_id?: string
  device_id: string
  created_at: string
  updated_at: string
}

export interface GameHistory {
  id: string
  user_id: string
  seed: string
  time: number
  created_at: string
}

export interface UserCosmetic {
  id: string
  user_id: string
  cosmetic_id: string
  name: string
  variation?: string
  created_at: string
}
