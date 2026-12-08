-- Create the trigger_set_timestamp function
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the sweeper_users table
CREATE TABLE sweeper_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username TEXT NOT NULL,
  emoji TEXT NOT NULL,
  coin_count INTEGER NOT NULL DEFAULT 0,
  auth_user_id UUID UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create the game_history table
CREATE TABLE game_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES sweeper_users(id),
  seed TEXT NOT NULL,
  time INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create the user_cosmetics table
CREATE TABLE user_cosmetics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES sweeper_users(id),
  cosmetic_id TEXT NOT NULL,
  name TEXT NOT NULL,
  variation TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add triggers to update the updated_at column
CREATE TRIGGER set_timestamp
BEFORE UPDATE ON sweeper_users
FOR EACH ROW
EXECUTE PROCEDURE trigger_set_timestamp();

-- Create indexes
CREATE INDEX idx_sweeper_users_auth_user_id ON sweeper_users(auth_user_id);
CREATE INDEX idx_game_history_user_id ON game_history(user_id);
CREATE INDEX idx_user_cosmetics_user_id ON user_cosmetics(user_id);

