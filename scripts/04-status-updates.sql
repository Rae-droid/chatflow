-- Status Updates table for WhatsApp-like status feature

-- 1. Status updates table
CREATE TABLE IF NOT EXISTS status_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT,
  media_url TEXT,
  media_type VARCHAR(50), -- image, video
  text_color VARCHAR(7), -- hex color
  background_color VARCHAR(7), -- hex color
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP DEFAULT NOW() + INTERVAL '24 hours'
);

-- 2. Status viewers tracking
CREATE TABLE IF NOT EXISTS status_viewers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status_id UUID NOT NULL REFERENCES status_updates(id) ON DELETE CASCADE,
  viewer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  viewed_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(status_id, viewer_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_status_updates_user_id ON status_updates(user_id);
CREATE INDEX IF NOT EXISTS idx_status_updates_created_at ON status_updates(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_status_updates_expires_at ON status_updates(expires_at);
CREATE INDEX IF NOT EXISTS idx_status_viewers_status_id ON status_viewers(status_id);
CREATE INDEX IF NOT EXISTS idx_status_viewers_viewer_id ON status_viewers(viewer_id);

-- Enable Row Level Security
ALTER TABLE status_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_viewers ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Users can view status updates from users they are in conversation with
CREATE POLICY "Users can view status updates" ON status_updates FOR SELECT
  USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM conversation_members cm1
      JOIN conversation_members cm2 ON cm1.conversation_id = cm2.conversation_id
      WHERE cm1.user_id = auth.uid() AND cm2.user_id = status_updates.user_id
    )
  );

-- Users can create their own status updates
CREATE POLICY "Users can create status updates" ON status_updates FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Users can update their own status updates
CREATE POLICY "Users can update their own status" ON status_updates FOR UPDATE
  USING (user_id = auth.uid());

-- Users can delete their own status updates
CREATE POLICY "Users can delete their own status" ON status_updates FOR DELETE
  USING (user_id = auth.uid());

-- Status viewers: Users can track who viewed their status
CREATE POLICY "Users can view status viewers" ON status_viewers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM status_updates WHERE status_updates.id = status_viewers.status_id AND status_updates.user_id = auth.uid()
    ) OR
    status_viewers.viewer_id = auth.uid()
  );

-- Users can add themselves as viewers
CREATE POLICY "Users can mark status as viewed" ON status_viewers FOR INSERT
  WITH CHECK (viewer_id = auth.uid());
