-- Add phone_number column to users table if it doesn't exist
ALTER TABLE users
ADD COLUMN IF NOT EXISTS phone_number TEXT;

-- Create an index on phone_number for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_phone_number ON users(phone_number);
