import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from '@/lib/auth/jwt';

export async function GET(
  request: NextRequest,
  { params }: { params: { conversationId: string } }
) {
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

    // Verify user is a member of this conversation
    const { data: isMember } = await supabase
      .from('conversation_members')
      .select('id')
      .eq('conversation_id', params.conversationId)
      .eq('user_id', decoded.userId)
      .single();

    if (!isMember) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Get messages with sender info, attachments, and voice messages
    const { data: messages, error } = await supabase
      .from('messages')
      .select(`
        *,
        users (
          id,
          username,
          avatar_url
        ),
        attachments (*),
        voice_messages (*)
      `)
      .eq('conversation_id', params.conversationId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('[v0] Error fetching messages:', error);
      return NextResponse.json(
        { error: 'Failed to fetch messages' },
        { status: 500 }
      );
    }

    // Mark messages as read
    const messageIds = (messages || []).map(m => m.id);
    if (messageIds.length > 0) {
      await supabase
        .from('read_receipts')
        .insert(
          messageIds.map(mid => ({
            message_id: mid,
            user_id: decoded.userId,
            read_at: new Date().toISOString(),
          }))
        )
        .catch(() => null); // Ignore if already read
    }

    // Format response with voice message data
    const formattedMessages = (messages || []).map((msg: any) => {
      const voiceMsg = msg.voice_messages?.[0];
      return {
        ...msg,
        senderName: msg.users?.username,
        senderAvatar: msg.users?.avatar_url,
        voiceMessage: voiceMsg ? {
          url: voiceMsg.audio_url,
          duration: voiceMsg.duration,
        } : undefined,
      };
    });

    return NextResponse.json({
      messages: formattedMessages,
    });
  } catch (error) {
    console.error('[v0] Messages GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { conversationId: string } }
) {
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

    const { content } = await request.json();

    if (!content || typeof content !== 'string' || !content.trim()) {
      return NextResponse.json(
        { error: 'Message content is required' },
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

    // Verify user is a member of this conversation
    const { data: isMember } = await supabase
      .from('conversation_members')
      .select('id')
      .eq('conversation_id', params.conversationId)
      .eq('user_id', decoded.userId)
      .single();

    if (!isMember) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Create message
    const { data: message, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: params.conversationId,
        sender_id: decoded.userId,
        content: content.trim(),
      })
      .select('*')
      .single();

    if (error || !message) {
      console.error('[v0] Error creating message:', error);
      return NextResponse.json(
        { error: 'Failed to create message' },
        { status: 500 }
      );
    }

    // Get sender info
    const { data: sender } = await supabase
      .from('users')
      .select('username, avatar_url')
      .eq('id', decoded.userId)
      .single();

    const messageWithSender = {
      ...message,
      senderName: sender?.username,
      senderAvatar: sender?.avatar_url,
    };

    return NextResponse.json(
      { message: messageWithSender },
      { status: 201 }
    );
  } catch (error) {
    console.error('[v0] Messages POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
