-- Demo Accounts Schema
-- This script creates a table to track and manage demo accounts for testing

-- Create demo_accounts table
CREATE TABLE IF NOT EXISTS demo_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  avatar_emoji TEXT NOT NULL DEFAULT '👤',
  bio TEXT DEFAULT 'Demo account for testing',
  demo_index INTEGER NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_demo_accounts_phone ON demo_accounts(phone_number);
CREATE INDEX IF NOT EXISTS idx_demo_accounts_username ON demo_accounts(username);
CREATE INDEX IF NOT EXISTS idx_demo_accounts_user_id ON demo_accounts(user_id);

-- Add comment
COMMENT ON TABLE demo_accounts IS 'Tracks demo accounts used for testing the application';
