import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { jwtVerify } from '@/lib/auth/jwt';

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

export async function GET(
  request: NextRequest,
  { params }: { params: { conversationId: string } }
) {
  try {
    const token = request.headers.get('Authorization')?.split(' ')[1];
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwtVerify(token);
    if (!decoded) {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }

    const supabaseClient = getSupabaseClient();

    // Get conversation details
    const { data: conversation, error } = await supabaseClient
      .from('conversations')
      .select('id, name, type, created_by, avatar_url')
      .eq('id', params.conversationId)
      .single();

    if (error || !conversation) {
      return NextResponse.json(
        { message: 'Conversation not found' },
        { status: 404 }
      );
    }

    // Check if user is a member
    const { data: member, error: memberError } = await supabaseClient
      .from('conversation_members')
      .select('id')
      .eq('conversation_id', params.conversationId)
      .eq('user_id', decoded.userId)
      .single();

    if (memberError || !member) {
      return NextResponse.json(
        { message: 'You are not a member of this conversation' },
        { status: 403 }
      );
    }

    // For direct conversations, get the other user's online status
    let isOnline = false;
    if (conversation.type === 'direct') {
      const { data: otherMember } = await supabaseClient
        .from('conversation_members')
        .select('user_id')
        .eq('conversation_id', params.conversationId)
        .neq('user_id', decoded.userId)
        .single();

      if (otherMember) {
        const { data: user } = await supabaseClient
          .from('users')
          .select('status')
          .eq('id', otherMember.user_id)
          .single();

        isOnline = user?.status === 'online';
      }
    }

    return NextResponse.json({
      conversation: {
        id: conversation.id,
        name: conversation.name,
        type: conversation.type,
        avatar_url: conversation.avatar_url,
        is_online: isOnline,
      },
    });
  } catch (error) {
    console.error('[v0] Error fetching conversation details:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
