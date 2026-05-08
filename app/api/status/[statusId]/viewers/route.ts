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

// GET - Get viewers of a status
export async function GET(
  request: NextRequest,
  { params }: { params: { statusId: string } }
) {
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
    
    // Check if user owns the status
    const { data: status, error: statusError } = await supabaseClient
      .from('status_updates')
      .select('user_id')
      .eq('id', params.statusId)
      .single();

    if (statusError || !status) {
      return NextResponse.json(
        { message: 'Status not found' },
        { status: 404 }
      );
    }

    if (status.user_id !== decoded.userId) {
      return NextResponse.json(
        { message: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Get viewers
    const { data: viewers, error: viewersError } = await supabaseClient
      .from('status_viewers')
      .select(
        `
        id,
        viewer_id,
        viewed_at,
        users:viewer_id (
          id,
          username,
          display_name,
          avatar_url
        )
      `
      )
      .eq('status_id', params.statusId)
      .order('viewed_at', { ascending: false });

    if (viewersError) throw viewersError;

    return NextResponse.json(viewers, { status: 200 });
  } catch (error) {
    console.error('[v0] Error fetching viewers:', error);
    return NextResponse.json(
      { message: 'Failed to fetch viewers' },
      { status: 500 }
    );
  }
}

// POST - Mark status as viewed
export async function POST(
  request: NextRequest,
  { params }: { params: { statusId: string } }
) {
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
    
    // Check if status exists
    const { data: status, error: statusError } = await supabaseClient
      .from('status_updates')
      .select('id, expires_at')
      .eq('id', params.statusId)
      .single();

    if (statusError || !status) {
      return NextResponse.json(
        { message: 'Status not found' },
        { status: 404 }
      );
    }

    // Check if status has expired
    if (new Date(status.expires_at) < new Date()) {
      return NextResponse.json(
        { message: 'Status has expired' },
        { status: 410 }
      );
    }

    // Insert or update viewer record
    const { error: insertError } = await supabaseClient
      .from('status_viewers')
      .upsert({
        status_id: params.statusId,
        viewer_id: decoded.userId,
        viewed_at: new Date().toISOString(),
      });

    if (insertError) throw insertError;

    console.log('[v0] Status marked as viewed:', params.statusId);
    return NextResponse.json(
      { message: 'Status marked as viewed' },
      { status: 200 }
    );
  } catch (error) {
    console.error('[v0] Error marking status as viewed:', error);
    return NextResponse.json(
      { message: 'Failed to mark status as viewed' },
      { status: 500 }
    );
  }
}
