export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          coins: number
        }
        Insert: {
          id: string
          email: string
          coins?: number
        }
        Update: {
          id?: string
          email?: string
          coins?: number
        }
      }
      game_history: {
        Row: {
          id: number
          user_id: string
          won: boolean
          time_spent: number
          seed: string
          created_at: string
        }
        Insert: {
          user_id: string
          won: boolean
          time_spent: number
          seed: string
        }
        Update: {
          id?: number
          user_id?: string
          won?: boolean
          time_spent?: number
          seed?: string
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}

