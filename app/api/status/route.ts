import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let supabase: any;

const getSupabaseClient = () => {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables');
  }
  if (!supabase) {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
  }
  return supabase;
};

interface StatusPayload {
  content: string;
  mediaUrl?: string;
  mediaType?: string;
  textColor: string;
  backgroundColor: string;
}

// GET - Retrieve status updates from contacts
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { message: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    const token = authHeader.slice(7);
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'your-secret-key'
    ) as { userId: string; phone: string };

    const supabaseClient = getSupabaseClient();
    
    // Get user's contacts from conversations
    const { data: conversations, error: convoError } = await supabaseClient
      .from('conversation_members')
      .select('conversation_id')
      .eq('user_id', decoded.userId);

    if (convoError) throw convoError;

    const conversationIds = conversations?.map((c) => c.conversation_id) || [];

    // Get all unique users from these conversations
    const { data: members, error: membersError } = await supabaseClient
      .from('conversation_members')
      .select('user_id')
      .in('conversation_id', conversationIds)
      .neq('user_id', decoded.userId);

    if (membersError) throw membersError;

    const contactIds = [...new Set(members?.map((m) => m.user_id) || [])];

    // Get active status updates from contacts
    const { data: statuses, error: statusError } = await supabaseClient
      .from('status_updates')
      .select(
        `
        id,
        user_id,
        content,
        media_url,
        media_type,
        text_color,
        background_color,
        created_at,
        users:user_id (
          id,
          username,
          display_name,
          avatar_url,
          status
        )
      `
      )
      .in('user_id', contactIds)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false });

    if (statusError) throw statusError;

    // Get viewed status IDs for current user
    const { data: viewedStatuses, error: viewedError } = await supabaseClient
      .from('status_viewers')
      .select('status_id')
      .eq('viewer_id', decoded.userId);

    if (viewedError) throw viewedError;

    const viewedStatusIds = new Set(
      viewedStatuses?.map((v) => v.status_id) || []
    );

    // Enrich status data with viewer count and viewed status
    const enrichedStatuses = statuses?.map((status) => ({
      ...status,
      viewed: viewedStatusIds.has(status.id),
    }));

    return NextResponse.json(enrichedStatuses, { status: 200 });
  } catch (error) {
    console.error('[v0] Error fetching statuses:', error);
    return NextResponse.json(
      { message: 'Failed to fetch statuses' },
      { status: 500 }
    );
  }
}

// POST - Create a new status
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { message: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    const token = authHeader.slice(7);
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'your-secret-key'
    ) as { userId: string; phone: string };

    const body: StatusPayload = await request.json();

    if (!body.content || !body.textColor || !body.backgroundColor) {
      return NextResponse.json(
        { message: 'Missing required fields' },
        { status: 400 }
      );
    }

    const supabaseClient = getSupabaseClient();
    
    // Insert status update
    const { data: status, error } = await supabaseClient
      .from('status_updates')
      .insert({
        user_id: decoded.userId,
        content: body.content,
        media_url: body.mediaUrl,
        media_type: body.mediaType,
        text_color: body.textColor,
        background_color: body.backgroundColor,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    console.log('[v0] Status created:', status.id);
    return NextResponse.json(status, { status: 201 });
  } catch (error) {
    console.error('[v0] Error creating status:', error);
    return NextResponse.json(
      { message: 'Failed to create status' },
      { status: 500 }
    );
  }
}
