-- Add device_id column to sweeper_users table
ALTER TABLE sweeper_users
ADD COLUMN device_id UUID;

-- Create index on device_id
CREATE INDEX idx_sweeper_users_device_id ON sweeper_users(device_id);

-- Update existing rows with a new UUID for device_id
UPDATE sweeper_users
SET device_id = uuid_generate_v4()
WHERE device_id IS NULL;

-- Make device_id NOT NULL after updating existing rows
ALTER TABLE sweeper_users
ALTER COLUMN device_id SET NOT NULL;

