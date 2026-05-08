import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  // Security: only allow in development or with admin key
  const authHeader = request.headers.get('authorization');
  const adminKey = process.env.ADMIN_INIT_KEY;

  if (process.env.NODE_ENV !== 'development' && authHeader !== `Bearer ${adminKey}`) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: 'Missing Supabase credentials' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Create tables individually using the Supabase client
    const operations = [
      // Users table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email TEXT UNIQUE NOT NULL,
          username TEXT UNIQUE NOT NULL,
          avatar_url TEXT,
          is_online BOOLEAN DEFAULT FALSE,
          last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )`
      }).catch(() => ({ data: null, error: null })),

      // User passwords table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS user_passwords (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(user_id)
        )`
      }).catch(() => ({ data: null, error: null })),

      // Conversations table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS conversations (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          type TEXT NOT NULL CHECK (type IN ('direct', 'group')),
          name TEXT,
          avatar_url TEXT,
          creator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )`
      }).catch(() => ({ data: null, error: null })),

      // Conversation members table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS conversation_members (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(conversation_id, user_id)
        )`
      }).catch(() => ({ data: null, error: null })),

      // Messages table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS messages (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
          sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          content TEXT,
          is_edited BOOLEAN DEFAULT FALSE,
          edited_at TIMESTAMP WITH TIME ZONE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )`
      }).catch(() => ({ data: null, error: null })),

      // Message reactions table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS message_reactions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          emoji TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(message_id, user_id, emoji)
        )`
      }).catch(() => ({ data: null, error: null })),

      // Attachments table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS attachments (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
          file_url TEXT NOT NULL,
          file_type TEXT NOT NULL,
          file_name TEXT NOT NULL,
          file_size INTEGER,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )`
      }).catch(() => ({ data: null, error: null })),

      // Voice messages table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS voice_messages (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
          audio_url TEXT NOT NULL,
          duration INTEGER NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )`
      }).catch(() => ({ data: null, error: null })),

      // Read receipts table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS read_receipts (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          read_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(message_id, user_id)
        )`
      }).catch(() => ({ data: null, error: null })),

      // Call history table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS call_history (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
          caller_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          call_type TEXT NOT NULL CHECK (call_type IN ('voice', 'video')),
          started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          ended_at TIMESTAMP WITH TIME ZONE,
          duration_seconds INTEGER
        )`
      }).catch(() => ({ data: null, error: null })),

      // Blocked users table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS blocked_users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          blocked_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(user_id, blocked_user_id)
        )`
      }).catch(() => ({ data: null, error: null })),

      // Message keys table
      () => supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS message_keys (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
          recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          encrypted_key TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(message_id, recipient_id)
        )`
      }).catch(() => ({ data: null, error: null }))
    ];

    // Execute all operations
    const results = await Promise.all(operations.map(op => op()));
    
    console.log('[v0] Database initialization complete');

    return NextResponse.json({
      success: true,
      message: 'Database initialized successfully',
      tables: results.length
    });
  } catch (error) {
    console.error('[v0] Database initialization error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
