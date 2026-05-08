import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from '@/lib/auth/jwt';

export async function GET(request: NextRequest) {
  try {
    // Get auth token from cookies or Authorization header
    let token = request.cookies.get('auth_token')?.value;
    
    if (!token) {
      const authHeader = request.headers.get('Authorization');
      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.slice(7);
      }
    }
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const decoded = jwtVerify(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get conversations for the user
    const { data: conversations, error } = await supabase
      .from('conversation_members')
      .select(`
        conversation_id,
        conversations (
          id,
          type,
          name,
          avatar_url,
          created_at
        )
      `)
      .eq('user_id', decoded.userId);

    if (error) {
      console.error('[v0] Error fetching conversations:', error);
      return NextResponse.json(
        { error: 'Failed to fetch conversations' },
        { status: 500 }
      );
    }

    // Get last message for each conversation
    const conversationList = await Promise.all(
      (conversations || []).map(async (conv: any) => {
        const { data: lastMessage } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conv.conversations.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        return {
          id: conv.conversations.id,
          type: conv.conversations.type,
          name: conv.conversations.name,
          avatar_url: conv.conversations.avatar_url,
          lastMessage: lastMessage?.content || '',
          lastMessageTime: lastMessage?.created_at,
        };
      })
    );

    return NextResponse.json({
      conversations: conversationList.sort(
        (a, b) =>
          new Date(b.lastMessageTime || 0).getTime() -
          new Date(a.lastMessageTime || 0).getTime()
      ),
    });
  } catch (error) {
    console.error('[v0] Conversations API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get auth token from cookies or Authorization header
    let token = request.cookies.get('auth_token')?.value;
    
    if (!token) {
      const authHeader = request.headers.get('Authorization');
      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.slice(7);
      }
    }
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const decoded = jwtVerify(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const { type, name, participantIds } = await request.json();

    if (!type || !participantIds || !Array.isArray(participantIds)) {
      return NextResponse.json(
        { error: 'Missing or invalid parameters' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Create conversation
    const { data: conversation, error: convError } = await supabase
      .from('conversations')
      .insert({
        type,
        name: type === 'group' ? name : undefined,
        creator_id: decoded.userId,
      })
      .select()
      .single();

    if (convError || !conversation) {
      console.error('[v0] Error creating conversation:', convError);
      return NextResponse.json(
        { error: 'Failed to create conversation' },
        { status: 500 }
      );
    }

    // Add members
    const members = [
      { conversation_id: conversation.id, user_id: decoded.userId },
      ...participantIds.map((id: string) => ({
        conversation_id: conversation.id,
        user_id: id,
      })),
    ];

    const { error: membersError } = await supabase
      .from('conversation_members')
      .insert(members);

    if (membersError) {
      console.error('[v0] Error adding members:', membersError);
      return NextResponse.json(
        { error: 'Failed to add members' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { conversation },
      { status: 201 }
    );
  } catch (error) {
    console.error('[v0] Create conversation error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
