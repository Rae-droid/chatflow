import { put } from '@vercel/blob';
import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from '@/lib/auth/jwt';

export async function POST(
  request: NextRequest,
  { params }: { params: { conversationId: string } }
) {
  try {
    const token = request.cookies.get('auth_token')?.value;
    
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

    const formData = await request.formData();
    const audioFile = formData.get('file') as File;
    const duration = parseInt(formData.get('duration') as string) || 0;

    if (!audioFile) {
      return NextResponse.json(
        { error: 'No audio file provided' },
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

    // Upload audio file to Vercel Blob
    const blob = await put(
      `voice/${params.conversationId}/${Date.now()}.webm`,
      audioFile,
      {
        access: 'public',
      }
    );

    // Create message
    const { data: message, error: messageError } = await supabase
      .from('messages')
      .insert({
        conversation_id: params.conversationId,
        sender_id: decoded.userId,
        content: '🎙️ Voice message',
      })
      .select()
      .single();

    if (messageError || !message) {
      console.error('[v0] Error creating message:', messageError);
      return NextResponse.json(
        { error: 'Failed to create message' },
        { status: 500 }
      );
    }

    // Create voice message record
    const { error: voiceError } = await supabase
      .from('voice_messages')
      .insert({
        message_id: message.id,
        audio_url: blob.url,
        duration: duration,
      });

    if (voiceError) {
      console.error('[v0] Error creating voice message record:', voiceError);
    }

    // Get sender info
    const { data: sender } = await supabase
      .from('users')
      .select('username, avatar_url')
      .eq('id', decoded.userId)
      .single();

    return NextResponse.json({
      message: {
        ...message,
        senderName: sender?.username,
        senderAvatar: sender?.avatar_url,
        voiceMessage: {
          url: blob.url,
          duration,
        },
      },
    });
  } catch (error) {
    console.error('[v0] Voice message API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
