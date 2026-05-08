-- Contact Sync Schema
-- Tables for managing contact synchronization and matching

-- Create contacts table
CREATE TABLE IF NOT EXISTS contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  verified BOOLEAN DEFAULT FALSE,
  synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, phone_number)
);

-- Create contact_matches table
CREATE TABLE IF NOT EXISTS contact_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  matched_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_score INTEGER DEFAULT 0,
  match_type TEXT DEFAULT 'phone', -- 'phone', 'email', 'name'
  matched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(contact_id, matched_user_id)
);

-- Create sync_logs table for tracking sync history
CREATE TABLE IF NOT EXISTS sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sync_date DATE DEFAULT CURRENT_DATE,
  contact_count INTEGER DEFAULT 0,
  matches_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'success', -- 'success', 'partial', 'failed'
  error_message TEXT,
  synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_contacts_user_id ON contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_contacts_phone_number ON contacts(phone_number);
CREATE INDEX IF NOT EXISTS idx_contacts_user_phone ON contacts(user_id, phone_number);
CREATE INDEX IF NOT EXISTS idx_contact_matches_contact_id ON contact_matches(contact_id);
CREATE INDEX IF NOT EXISTS idx_contact_matches_matched_user_id ON contact_matches(matched_user_id);
CREATE INDEX IF NOT EXISTS idx_contact_matches_score ON contact_matches(match_score DESC);
CREATE INDEX IF NOT EXISTS idx_sync_logs_user_id ON sync_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_sync_logs_date ON sync_logs(sync_date DESC);

-- Add comments
COMMENT ON TABLE contacts IS 'Stores imported contacts from users device';
COMMENT ON TABLE contact_matches IS 'Tracks which app users match imported contacts';
COMMENT ON TABLE sync_logs IS 'Logs contact sync operations for rate limiting and debugging';

-- Add column comments
COMMENT ON COLUMN contact_matches.match_score IS 'Score 0-100: 100=exact phone, 75=email, 50=name similarity';
COMMENT ON COLUMN contact_matches.match_type IS 'Type of match: phone, email, or name similarity';
